// Verifică în cod că fiecare citat din raport există în chat. Citatele care nu există sunt scoase.
import type { ChatMessage } from "../whatsapp/parse";
import type { Quote, Report, Section } from "./schema";

function clean(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[„”“"'`’‘«»]/g, "")
    .replace(/[…]/g, "...")
    .replace(/\s+/g, " ")
    .trim();
}

export class QuoteIndex {
  private texts: string[];
  constructor(messages: ChatMessage[]) {
    this.texts = messages.filter((m) => m.kind === "text").map((m) => clean(m.text.replace(/\n/g, " ")));
  }
  /** Un citat e valid dacă fiecare bucată (separată prin „/”) apare într-un mesaj. */
  has(quote: string): boolean {
    const parts = quote
      .split(/\s\/\s|\n/)
      .map((p) => clean(p.replace(/^\.\.\.|\.\.\.$|^…|…$/g, "")))
      .filter((p) => p.length > 0);
    if (!parts.length) return false;
    return parts.every((p) => p.length < 2 || this.texts.some((t) => t.includes(p)));
  }
}

export function filterQuotes(quotes: Quote[], idx: QuoteIndex): { kept: Quote[]; dropped: number } {
  const kept = quotes.filter((q) => idx.has(q.text));
  return { kept, dropped: quotes.length - kept.length };
}

/** Scoate citatele inventate și ghilimelele din paragrafe care nu se regăsesc în chat. */
export function verifyReport<T extends { sections?: Section[]; teaser?: Section }>(report: T, idx: QuoteIndex): { report: T; dropped: number } {
  let dropped = 0;
  const fix = (s: Section): Section => {
    const r = filterQuotes(s.quotes ?? [], idx);
    dropped += r.dropped;
    // în paragrafe, o propoziție care conține un citat inexistent e scoasă cu totul
    const paragraphs = (s.paragraphs ?? [])
      .map((p) =>
        p
          .split(/(?<=[.!?])\s+/)
          .filter((sentence) => {
            const bad = [...sentence.matchAll(/„([^”]{4,400})”/g)].some((m) => !idx.has(m[1]));
            if (bad) dropped++;
            return !bad;
          })
          .join(" ")
          .trim(),
      )
      .filter(Boolean);
    return { ...s, quotes: r.kept, paragraphs };
  };
  const out = { ...report } as T & { sections?: Section[]; teaser?: Section };
  if (out.sections) out.sections = out.sections.map(fix);
  if (out.teaser) out.teaser = fix(out.teaser);
  return { report: out, dropped };
}

export type { Report };
