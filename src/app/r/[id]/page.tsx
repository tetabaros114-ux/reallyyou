"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Notification, SectionCard, keyHeader } from "@/components/ReportView";
import { StatsView } from "@/components/StatsView";
import { Avatar } from "@/components/Avatar";
import { CHARACTERS, type CharacterId } from "@/lib/ai/characters";
import { PRODUCTS, formatLei } from "@/lib/server/pricing";
import type { Preview, Report } from "@/lib/ai/schema";
import type { ChatStats } from "@/lib/whatsapp/stats";

interface View {
  report: {
    id: string; seq: number; character: CharacterId; question: string | null; status: string;
    product: string | null; preview: Preview | null; content: Report | null; error: string | null; paid: boolean;
  };
  chat: {
    id: string; owner: string; relType: string; isGroup: boolean; groupName: string | null; participants: string[];
    stats: ChatStats; credits: number; textAvailable: boolean;
  };
  reports: { id: string; seq: number; character: CharacterId; question: string | null; status: string; paid: boolean }[];
}

const WORKING = ["Citesc tot chatul, de la primul mesaj…", "Caut momentele în care s-a schimbat ceva…", "Verific fiecare citat…", "Scriu raportul…"];

export default function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const started = useRef(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/reports/${id}`, { headers: keyHeader(), cache: "no-store" });
    const data = await res.json();
    if (!res.ok) { setError(data.error ?? "Nu am găsit raportul."); return null; }
    setView(data);
    return data as View;
  }, [id]);

  const generate = useCallback(async () => {
    if (started.current) return;
    started.current = true;
    setBusy(true);
    try {
      const res = await fetch(`/api/reports/${id}/generate`, { method: "POST", headers: keyHeader() });
      const data = await res.json();
      if (!res.ok) setError(data.error ?? "Generarea a eșuat.");
      else setView(data);
    } finally {
      setBusy(false);
      started.current = false;
    }
  }, [id]);

  useEffect(() => {
    let poll: ReturnType<typeof setInterval> | undefined;
    let cancelled = false;
    (async () => {
      const v = await load();
      if (!v || cancelled) return;
      if (v.report.paid && v.report.status === "paid") void generate();
      if (v.report.status === "generating") {
        // altcineva (alt tab) generează deja: verificăm din 5 în 5 secunde
        setBusy(true);
        poll = setInterval(async () => {
          const nv = await load();
          if (nv && nv.report.status !== "generating") { clearInterval(poll); setBusy(false); }
        }, 5000);
      }
    })();
    return () => { cancelled = true; if (poll) clearInterval(poll); };
  }, [load, generate]);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setTick((x) => x + 1), 3500);
    return () => clearInterval(t);
  }, [busy]);

  // după plata cu Stripe, webhook-ul poate întârzia câteva secunde
  useEffect(() => {
    if (!view || view.report.paid) return;
    if (!new URLSearchParams(window.location.search).get("platit")) return;
    let n = 0;
    const t = setInterval(async () => {
      n++;
      const nv = await load();
      if (nv?.report.paid) { clearInterval(t); generate(); }
      if (n > 20) clearInterval(t);
    }, 2000);
    return () => clearInterval(t);
  }, [view, load, generate]);

  if (error && !view) return <Shell><div className="rounded-2xl border border-red/50 bg-red/10 p-4">{error}</div></Shell>;
  if (!view) return <Shell><div className="text-mute">Se încarcă…</div></Shell>;

  const { report, chat } = view;
  const content = report.content;
  const preview = report.preview;
  const verdict = content?.verdict ?? preview?.verdict;
  const safety = content?.safety ?? preview?.safety;

  return (
    <Shell>
      {view.reports.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {view.reports.map((r) => (
            <Link key={r.id} href={`/r/${r.id}`} className={`shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs ${r.id === report.id ? "border-coral text-ink" : "border-line text-mute"}`}>
              <Avatar id={r.character} size={18} /> Raport {r.seq}
            </Link>
          ))}
        </div>
      )}

      <div>
        <div className="text-xs uppercase tracking-widest text-mute">Raport {report.seq} · {CHARACTERS[report.character].name}</div>
        <h1 className="text-2xl font-extrabold tracking-tight mt-1">
          {report.question ? `„${report.question}”` : chat.isGroup ? `Grupul ${chat.groupName ?? ""}`.trim() : `Tu și ${chat.participants.find((p) => p !== chat.owner) ?? ""}`}
        </h1>
      </div>

      {safety?.flag && (
        <div className="rounded-2xl border border-warn/60 bg-warn/10 p-4 text-sm">
          {safety.note ? <p className="mb-2">{safety.note}</p> : null}
          Dacă tu sau cineva din chat e în pericol, sună la <b>112</b>. TelVerde Antisuicid: <b>0800 801 200</b>. Linia pentru victimele violenței domestice: <b>0800 500 333</b>.
        </div>
      )}

      {verdict && (
        <Notification character={report.character}>
          <p className="text-lg font-bold leading-snug">{verdict.headline}</p>
          <p className="text-[15px] text-ink/85 mt-2 leading-relaxed">{verdict.body}</p>
        </Notification>
      )}

      {report.seq === 1 && <StatsView stats={chat.stats} owner={chat.owner} />}

      {busy && (
        <Notification character={report.character} time="lucrez">
          <p className="text-[15px]">{WORKING[tick % WORKING.length]}</p>
          <p className="text-xs text-mute mt-1">Durează 1–2 minute. Poți lăsa pagina deschisă.</p>
        </Notification>
      )}

      {content && (
        <div className="space-y-4">
          {content.sections.map((s) => <SectionCard key={s.id} s={s} owner={chat.owner} reportId={report.id} />)}
        </div>
      )}

      {!content && preview && (
        <div className="space-y-4">
          <SectionCard s={preview.teaser} owner={chat.owner} />
          {!report.paid && (
            <>
              <div className="relative">
                <div className="space-y-3">
                  {preview.lockedTitles.slice(0, 4).map((t) => (
                    <section key={t} className="rounded-3xl border border-line bg-panel p-5">
                      <h3 className="text-lg font-bold mb-2">{t}</h3>
                      <p className="locked text-[15px]">Aici e partea pe care nu vrei s-o citești, dar trebuie. Fiecare propoziție are o dovadă din chat și o oră exactă la care s-a întâmplat.</p>
                    </section>
                  ))}
                </div>
              </div>
              <Paywall view={view} />
            </>
          )}
        </div>
      )}

      {!content && !preview && !report.paid && <Paywall view={view} />}

      {report.status === "failed" && report.paid && !busy && (
        <div className="rounded-2xl border border-red/50 bg-red/10 p-4 text-sm">
          {report.error}
          <button className="btn mt-3 w-full" onClick={() => generate()}>Încearcă din nou</button>
        </div>
      )}
      {error && view && <div className="rounded-2xl border border-red/50 bg-red/10 p-4 text-sm">{error}</div>}

      {content && <NextReport view={view} suggestions={content.suggestedQuestions} onCreated={(rid) => router.push(`/r/${rid}`)} />}

      <DeleteChat chatId={chat.id} />
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex-1 max-w-xl w-full mx-auto px-4 py-5 space-y-5">
      <Link href="/" className="font-extrabold text-lg tracking-tight">ReallyYou<span className="text-coral">?</span></Link>
      {children}
    </main>
  );
}

function Paywall({ view }: { view: View }) {
  const [busy, setBusy] = useState<string | null>(null);
  const { report, chat } = view;
  const options = report.seq > 1 ? (["followup"] as const) : chat.isGroup ? (["group"] as const) : (["bundle", "report"] as const);
  async function pay(product: string) {
    setBusy(product);
    const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json", ...keyHeader() }, body: JSON.stringify({ reportId: report.id, product }) });
    const data = await res.json();
    if (data.url) window.location.assign(data.url);
    else { alert(data.error ?? "Plata n-a pornit."); setBusy(null); }
  }
  return (
    <div className="fade-up rounded-3xl border border-coral/60 bg-coral/10 p-5 space-y-3">
      <div className="font-bold text-lg">Deblochează tot raportul</div>
      <p className="text-sm text-ink/80">Secțiunile încuiate sunt deja planificate pentru chatul tău. Le scriem imediat după plată, în 1–2 minute.</p>
      {options.map((p) => (
        <button key={p} onClick={() => pay(p)} disabled={!!busy} className={p === "bundle" ? "btn w-full justify-between" : "btn-ghost w-full justify-between"}>
          <span className="text-left">
            <span className="block">{PRODUCTS[p].name}{p === "bundle" ? " · recomandat" : ""}</span>
            <span className={`block text-xs font-normal ${p === "bundle" ? "text-[#1a0d09]/70" : "text-mute"}`}>{PRODUCTS[p].description}</span>
          </span>
          <span className="text-right tabular whitespace-nowrap shrink-0 pl-3">
            {p === "bundle" && <span className="block text-xs font-normal line-through text-[#1a0d09]/60">{formatLei(PRODUCTS.report.amount + 3 * PRODUCTS.followup.amount)}</span>}
            {busy === p ? "…" : formatLei(PRODUCTS[p].amount)}
          </span>
        </button>
      ))}
      <p className="text-xs text-mute">Plată securizată prin Stripe: card, Apple Pay sau Google Pay. Primești și linkul pe email.</p>
    </div>
  );
}

function NextReport({ view, suggestions, onCreated }: { view: View; suggestions: string[]; onCreated: (id: string) => void }) {
  const nextSeq = view.reports.length + 1;
  const available = (Object.values(CHARACTERS)).filter((c) => c.unlocksAt <= nextSeq && (view.chat.isGroup ? c.forGroups : c.id !== "99plus"));
  const [character, setCharacter] = useState<CharacterId>(available.find((c) => c.id !== view.report.character)?.id ?? available[0].id);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!view.chat.textAvailable) return <p className="text-sm text-mute">Chatul a fost șters automat. Pentru un raport nou, încarcă-l din nou.</p>;

  async function create(question: string) {
    setBusy(true);
    setErr(null);
    const res = await fetch(`/api/chats/${view.chat.id}/followup`, { method: "POST", headers: { "Content-Type": "application/json", ...keyHeader() }, body: JSON.stringify({ question, character }) });
    const data = await res.json();
    if (!res.ok) { setErr(data.error); setBusy(false); return; }
    if (data.paid) return onCreated(data.reportId);
    const pay = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json", ...keyHeader() }, body: JSON.stringify({ reportId: data.reportId, product: "followup" }) });
    const p = await pay.json();
    if (p.url) window.location.assign(p.url);
    else { setErr(p.error ?? "Plata n-a pornit."); setBusy(false); }
  }

  return (
    <div className="rounded-3xl border border-line bg-panel p-5 space-y-4">
      <div className="font-bold text-lg">Sapă mai adânc</div>
      <div className="flex gap-2 flex-wrap">
        {available.map((c) => (
          <button key={c.id} onClick={() => setCharacter(c.id)} className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm ${character === c.id ? "border-coral text-ink" : "border-line text-mute"}`}>
            <Avatar id={c.id} size={20} /> {c.name}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {suggestions.map((s) => (
          <button key={s} disabled={busy} onClick={() => create(s)} className="w-full text-left rounded-2xl border border-line bg-panel-2 px-4 py-3 text-[15px] hover:border-coral/60">{s}</button>
        ))}
      </div>
      <div className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={300} placeholder="Sau scrie întrebarea ta…" className="flex-1 rounded-2xl bg-panel-2 border border-line px-4 py-3 text-[15px] outline-none focus:border-coral/60" />
        <button disabled={busy || q.trim().length < 5} onClick={() => create(q)} className="btn !px-4">Întreabă</button>
      </div>
      <p className="text-xs text-mute">
        {view.chat.credits > 0 ? `Ai ${view.chat.credits} rapoarte incluse în pachet.` : `Un raport nou costă ${formatLei(PRODUCTS.followup.amount)}.`}
      </p>
      {err && <p className="text-sm text-red">{err}</p>}
    </div>
  );
}

function DeleteChat({ chatId }: { chatId: string }) {
  const router = useRouter();
  async function del() {
    if (!confirm("Ștergi chatul și toate rapoartele lui? Nu se pot recupera.")) return;
    await fetch(`/api/chats/${chatId}`, { method: "DELETE", headers: keyHeader() });
    router.push("/");
  }
  return (
    <div className="text-center pt-4">
      <button onClick={del} className="text-xs text-mute underline">Șterge chatul și rapoartele</button>
    </div>
  );
}
