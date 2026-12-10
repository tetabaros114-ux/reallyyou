"use client";
import { useState } from "react";
import { Avatar } from "./Avatar";
import { Reveal } from "./Reveal";
import { displayName } from "./StatsView";
import { CHARACTERS, type CharacterId } from "@/lib/ai/characters";
import type { Quote, Section } from "@/lib/ai/schema";

export function Notification({ character, children, time = "acum" }: { character: CharacterId; children: React.ReactNode; time?: string }) {
  const c = CHARACTERS[character];
  return (
    <div className="notif notif-in p-4 flex gap-3">
      <div className="shrink-0"><Avatar id={character} size={38} /></div>
      <div className="min-w-0 flex-1">
        <div className="flex justify-between text-xs text-mute mb-1">
          <span className="font-semibold text-ink/90">{c.name}</span>
          <span>{time}</span>
        </div>
        {children}
      </div>
    </div>
  );
}

function QuoteBubble({ q, owner }: { q: Quote; owner: string }) {
  const mine = q.author === owner;
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"} my-2`}>
      <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-[15px] ${mine ? "bg-coral/20 border border-coral/40 rounded-br-md" : "bg-panel-2 border border-line rounded-bl-md"}`}>
        <div className="whitespace-pre-wrap">{q.text}</div>
        <div className="text-[11px] text-mute mt-1">{displayName(q.author, owner)} · {q.date}</div>
      </div>
    </div>
  );
}

const TONE: Record<string, string> = {
  good: "border-mint/40",
  bad: "border-red/40",
  warning: "border-warn/50",
  neutral: "border-line",
};

export function SectionCard({ s, owner, reportId, locked = false }: { s: Section; owner: string; reportId?: string; locked?: boolean }) {
  const [sent, setSent] = useState<string | null>(null);
  async function vote(value: string) {
    if (!reportId || sent) return;
    setSent(value);
    await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json", ...keyHeader() }, body: JSON.stringify({ reportId, sectionId: s.id, value }) }).catch(() => {});
  }
  return (
    <Reveal>
    <section className={`rounded-3xl border bg-panel p-5 ${TONE[s.tone] ?? TONE.neutral} ${locked ? "locked" : ""}`}>
      <h3 className={`text-lg font-bold mb-2 ${s.tone === "good" ? "text-mint" : s.tone === "bad" ? "text-red" : ""}`}>{s.title}</h3>
      {s.paragraphs.map((p, i) => <p key={i} className="text-[15px] leading-relaxed text-ink/90 mb-3">{p}</p>)}
      {s.quotes.map((q, i) => <QuoteBubble key={i} q={q} owner={owner} />)}
      {s.bullets.length > 0 && (
        <ul className="mt-2 space-y-1.5 text-[15px]">
          {s.bullets.map((b, i) => <li key={i} className="pl-4 relative before:content-[''] before:absolute before:left-0 before:top-2.5 before:w-1.5 before:h-1.5 before:rounded-full before:bg-coral">{b}</li>)}
        </ul>
      )}
      {reportId && !locked && (
        <div className="flex gap-2 mt-4 text-xs">
          {[["adevarat", "E adevărat"], ["nu_e_asa", "Nu e așa"], ["m_a_ajutat", "M-a ajutat"]].map(([v, l]) => (
            <button key={v} onClick={() => vote(v)} disabled={!!sent} className={`px-3 py-1.5 rounded-full border ${sent === v ? "border-coral text-coral" : "border-line text-mute"} disabled:cursor-default`}>{l}</button>
          ))}
        </div>
      )}
    </section>
    </Reveal>
  );
}

/** Cheia din linkul de email (?k=...) e trimisă ca header; altfel ajunge cookie-ul. */
export function keyHeader(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const k = new URLSearchParams(window.location.search).get("k");
  return k ? { "x-ry-key": k } : {};
}
