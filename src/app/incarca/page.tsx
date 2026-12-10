"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import JSZip from "jszip";
import { parseWhatsApp, type ParsedChat } from "@/lib/whatsapp/parse";
import { Avatar } from "@/components/Avatar";

const REL = [
  ["cuplu", "Suntem împreună"],
  ["fost", "Ne-am despărțit"],
  ["crush", "Ne cunoaștem / crush"],
  ["prieteni", "Prieteni"],
  ["familie", "Familie"],
] as const;

const LOADING = [
  "Telefonul citește chatul…",
  "Numără cine a început conversațiile…",
  "Caută mesajele de la 3 noaptea…",
  "Verifică fiecare citat…",
];

async function readChatFile(file: File): Promise<string> {
  if (file.name.toLowerCase().endsWith(".txt")) return file.text();
  const zip = await JSZip.loadAsync(file);
  const txts = Object.values(zip.files).filter((f) => !f.dir && f.name.toLowerCase().endsWith(".txt"));
  const main = txts.find((f) => /_chat\.txt$|whatsapp/i.test(f.name)) ?? txts[0];
  if (!main) throw new Error("În arhivă nu e niciun fișier .txt. Exportă chatul din WhatsApp, fără media.");
  return main.async("string");
}

async function gzip(text: string): Promise<Blob> {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Response(stream).blob();
}

const b64url = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export default function UploadPage() {
  const router = useRouter();
  const [text, setText] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [chat, setChat] = useState<ParsedChat | null>(null);
  const [owner, setOwner] = useState("");
  const [rel, setRel] = useState("cuplu");
  const [adult, setAdult] = useState(false);
  const [sensitive, setSensitive] = useState(false);
  const [bench, setBench] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setTick((x) => x + 1), 2200);
    return () => clearInterval(t);
  }, [busy]);

  async function onFile(f: File | undefined) {
    if (!f) return;
    setError(null);
    setChat(null);
    try {
      const t = await readChatFile(f);
      const parsed = parseWhatsApp(t);
      if (parsed.messages.length < 30 || parsed.participants.length < 2) throw new Error("N-am putut citi chatul. Folosește „Exportă chatul”, fără media.");
      setText(t);
      setFileName(f.name);
      setChat(parsed);
      setOwner("");
      if (parsed.isGroup) setRel("grup");
    } catch (e) {
      setError(e instanceof Error ? e.message : "N-am putut citi fișierul.");
    }
  }

  async function submit() {
    if (!text || !chat) return;
    setBusy(true);
    setError(null);
    try {
      const groupName = /WhatsApp Chat - (.+?)(\.zip|\.txt)?$/i.exec(fileName.replace(/^[0-9a-f]{8}-/i, ""))?.[1];
      const meta = { owner, relType: chat.isGroup ? "grup" : rel, groupName, consent: { adult, sensitive, benchmarks: bench } };
      const res = await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/gzip", "x-ry-meta": b64url(JSON.stringify(meta)) },
        body: await gzip(text),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Ceva n-a mers.");
      router.push(`/r/${data.reportId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ceva n-a mers.");
      setBusy(false);
    }
  }

  const days = chat && chat.messages.length ? Math.max(1, Math.round((chat.messages[chat.messages.length - 1].ts - chat.messages[0].ts) / 864e5)) : 0;
  const ready = !!chat && !!owner && adult && sensitive && !busy;

  return (
    <main className="flex-1 max-w-xl w-full mx-auto px-5 py-6">
      <Link href="/" className="font-extrabold text-lg tracking-tight">ReallyYou<span className="text-coral">?</span></Link>

      <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mt-8">
        <span className="mask"><span>Urcă chatul.</span></span>
      </h1>
      <ol className="fade-up mt-5 grid grid-cols-3 gap-2 text-[13px]" style={{ animationDelay: "150ms" }}>
        {[["1", "Deschide conversația și apasă pe nume"], ["2", "„Exportă chatul”"], ["3", "„Fără media”, apoi urcă .zip aici"]].map(([n, t]) => (
          <li key={n} className="rounded-2xl border border-line bg-panel p-3"><div className="text-coral font-extrabold text-xs mb-1">0{n}</div>{t}</li>
        ))}
      </ol>

      <label className="fade-up mt-4 block rounded-3xl border-2 border-dashed border-line hover:border-coral/60 bg-panel p-8 text-center cursor-pointer transition">
        <input type="file" accept=".zip,.txt" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        {chat ? (
          <div>
            <div className="font-semibold">{chat.isGroup ? "Chat de grup" : "Chat în doi"} · {chat.messages.length.toLocaleString("ro-RO")} mesaje · {days} zile</div>
            <div className="text-sm text-mute mt-1">{fileName} · apasă ca să alegi alt fișier</div>
          </div>
        ) : (
          <div>
            <div className="font-semibold">Alege fișierul .zip sau .txt</div>
            <div className="text-sm text-mute mt-1">Fișierul e citit întâi aici, pe telefonul tău. Cifrele apar înainte să trimiți ceva.</div>
          </div>
        )}
      </label>

      {chat && (
        <div className="fade-up mt-6 space-y-6">
          <div>
            <div className="font-semibold mb-2">Care ești tu?</div>
            <div className="flex flex-wrap gap-2">
              {chat.participants.slice(0, 30).map((p) => (
                <button key={p} onClick={() => setOwner(p)} className={`px-4 py-2 rounded-full border text-sm ${owner === p ? "border-coral bg-coral/15 text-ink" : "border-line bg-panel text-mute"}`}>{p}</button>
              ))}
            </div>
          </div>

          {!chat.isGroup && (
            <div>
              <div className="font-semibold mb-2">Ce relație aveți?</div>
              <div className="flex flex-wrap gap-2">
                {REL.map(([v, l]) => (
                  <button key={v} onClick={() => setRel(v)} className={`px-4 py-2 rounded-full border text-sm ${rel === v ? "border-coral bg-coral/15 text-ink" : "border-line bg-panel text-mute"}`}>{l}</button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3 text-sm">
            <label className="flex gap-3 items-start"><input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-1 accent-[#ff6a4d]" /><span>Am cel puțin 18 ani și am participat la această conversație.</span></label>
            <label className="flex gap-3 items-start"><input type="checkbox" checked={sensitive} onChange={(e) => setSensitive(e.target.checked)} className="mt-1 accent-[#ff6a4d]" /><span>Sunt de acord ca chatul, care poate conține date sensibile, să fie prelucrat pentru raport și șters automat, conform <Link href="/confidentialitate" className="underline">politicii de confidențialitate</Link>.</span></label>
            <label className="flex gap-3 items-start text-mute"><input type="checkbox" checked={bench} onChange={(e) => setBench(e.target.checked)} className="mt-1 accent-[#ff6a4d]" /><span>Opțional: pot fi păstrate câteva numere anonime (fără text și fără nume), pentru comparații între relații.</span></label>
          </div>

          <button onClick={submit} disabled={!ready} className="btn w-full text-base">
            {busy ? "Se citește…" : "Vreau verdictul gratuit"}
          </button>
        </div>
      )}

      {busy && (
        <div className="mt-6 notif notif-in p-4 flex gap-3 items-center">
          <Avatar id={chat?.isGroup ? "99plus" : "telefonul"} size={36} />
          <div className="text-sm">{LOADING[tick % LOADING.length]}</div>
        </div>
      )}
      {error && <div className="mt-4 rounded-2xl border border-red/50 bg-red/10 p-4 text-sm">{error}</div>}
    </main>
  );
}
