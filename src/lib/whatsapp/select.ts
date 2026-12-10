// Alege fragmentele de chat trimise modelului: momentele-cheie, nu tot chatul.
import { formatLine, type ChatMessage, type ParsedChat } from "./parse";
import { norm, type ChatStats } from "./stats";

const CONFLICT = /nervi|supar|deranj|enerv|de ce|\bdc\b|te rog|raspunde|nu mai vreau|faci ce vrei|lasa-?ma|ma doare|nu ma intereseaza|scuze|imi pare rau|desparti|\bok\b\.?$|^\.$/;

interface Window {
  start: number;
  end: number;
  why: string;
  weight: number;
}

function addWindow(ws: Window[], center: number, before: number, after: number, why: string, weight: number, n: number) {
  ws.push({ start: Math.max(0, center - before), end: Math.min(n - 1, center + after), why, weight });
}

/**
 * Întoarce un text cu fragmente ordonate cronologic, separate prin titluri,
 * care încape în `budgetChars` caractere.
 */
export function selectExcerpts(chat: ParsedChat, stats: ChatStats, budgetChars: number): string {
  const msgs = chat.messages.filter((m) => m.kind !== "system" || m.author === "__system__" ? m.kind !== "system" : true);
  const n = msgs.length;
  if (!n) return "";
  const ws: Window[] = [];
  const byTs = (ts: number) => {
    let lo = 0, hi = n - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (msgs[mid].ts < ts) lo = mid + 1; else hi = mid;
    }
    return lo;
  };

  // început și final
  addWindow(ws, 0, 0, 40, "începutul exportului", 9, n);
  addWindow(ws, n - 1, 60, 0, "finalul exportului", 10, n);

  // blocări
  for (const b of stats.blocks) addWindow(ws, byTs(b.blockedAt), 45, 8, "blocare", 10, n);

  // tăceri lungi: ce s-a spus înainte și cine a rupt tăcerea
  for (const s of stats.silences.slice(0, 12)) {
    const k = byTs(s.to);
    addWindow(ws, k - 1, 15, 0, `înainte de ${s.days} zile de tăcere`, 7, n);
    addWindow(ws, k, 0, 15, `după ${s.days} zile de tăcere`, 7, n);
  }

  // zilele cu cele mai multe semne de conflict
  const dayScore = new Map<string, { score: number; idx: number[] }>();
  msgs.forEach((m, idx) => {
    if (m.kind !== "text") return;
    const d = new Date(m.ts).toISOString().slice(0, 10);
    if (!dayScore.has(d)) dayScore.set(d, { score: 0, idx: [] });
    const e = dayScore.get(d)!;
    if (CONFLICT.test(norm(m.text.trim()))) { e.score++; e.idx.push(idx); }
  });
  const hot = [...dayScore.entries()].sort((a, b) => b[1].score - a[1].score).slice(0, 14);
  for (const [day, e] of hot) {
    if (e.score < 3) continue;
    const mid = e.idx[Math.floor(e.idx.length / 2)];
    addWindow(ws, mid, 35, 35, `zi tensionată (${day})`, 8, n);
  }

  // cele mai lungi mesaje ale fiecăruia (de obicei declarații, reproșuri, scrisori)
  for (const p of stats.participants.slice(0, 8)) {
    const longest = msgs
      .map((m, idx) => ({ m, idx }))
      .filter((x) => x.m.author === p && x.m.kind === "text" && x.m.text.length < 6000)
      .sort((a, b) => b.m.text.length - a.m.text.length)
      .slice(0, stats.isGroup ? 2 : 6);
    for (const { idx } of longest) addWindow(ws, idx, 6, 8, `mesaj lung de la ${p}`, 6, n);
  }

  // câte un eșantion din fiecare lună, ca modelul să vadă și ritmul normal
  const seenMonth = new Set<string>();
  msgs.forEach((m, idx) => {
    const mo = new Date(m.ts).toISOString().slice(0, 7);
    const midMonth = new Date(m.ts).getUTCDate() >= 14;
    if (!seenMonth.has(mo) && midMonth) {
      seenMonth.add(mo);
      addWindow(ws, idx, 0, 18, `o zi obișnuită (${mo})`, 4, n);
    }
  });

  // îmbină ferestrele care se suprapun și taie după buget, în ordinea importanței
  ws.sort((a, b) => b.weight - a.weight);
  const chosen: Window[] = [];
  let used = 0;
  for (const w of ws) {
    const overlap = chosen.find((c) => w.start <= c.end + 3 && w.end >= c.start - 3);
    const lines = msgs.slice(w.start, w.end + 1).map((m) => formatLine(m, 500));
    const cost = lines.reduce((a, l) => a + l.length + 1, 0) + 60;
    if (overlap) {
      const newStart = Math.min(overlap.start, w.start), newEnd = Math.max(overlap.end, w.end);
      const extra = msgs.slice(newStart, newEnd + 1).length - (overlap.end - overlap.start + 1);
      if (used + extra * 80 > budgetChars) continue;
      used += extra * 80;
      overlap.start = newStart;
      overlap.end = newEnd;
      if (!overlap.why.includes(w.why)) overlap.why += `; ${w.why}`;
      continue;
    }
    if (used + cost > budgetChars) continue;
    used += cost;
    chosen.push({ ...w });
  }
  chosen.sort((a, b) => a.start - b.start);

  const out: string[] = [];
  for (const c of chosen) {
    out.push(`--- FRAGMENT (${c.why}) ---`);
    for (const m of msgs.slice(c.start, c.end + 1)) out.push(formatLine(m, 500));
  }
  let text = out.join("\n");
  if (text.length > budgetChars) text = text.slice(0, budgetChars);
  return text;
}

/** Tot chatul, compact, pentru modelul cu context lung (tăiat la buget). */
export function fullTranscript(chat: ParsedChat, budgetChars: number): string {
  const lines = chat.messages
    .filter((m) => m.kind !== "system")
    .map((m: ChatMessage) => formatLine(m, 800));
  let text = lines.join("\n");
  if (text.length > budgetChars) {
    // păstrăm începutul și, mai ales, finalul (relația „de acum”)
    const head = Math.floor(budgetChars * 0.25);
    text = text.slice(0, head) + "\n[... mijlocul chatului a fost scurtat ...]\n" + text.slice(text.length - (budgetChars - head));
  }
  return text;
}
