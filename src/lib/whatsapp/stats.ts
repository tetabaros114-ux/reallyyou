// Statistici calculate în cod, fără AI. Gratuite și exacte.
import type { ChatMessage, ParsedChat } from "./parse";

export interface PersonStats {
  name: string;
  messages: number;
  words: number;
  avgWords: number;
  questions: number;
  media: number;
  stickers: number;
  voiceNotes: number;
  deleted: number;
  callsStarted: number;
  callsMissed: number;
  initiations: number;
  medianReplyMin: number | null;
  bursts: number;
  /** mesaje urmate de un răspuns de la altcineva în 10 minute (procent) */
  repliedPct: number;
  keywords: Record<string, number>;
}

export interface BlockEvent {
  blockedAt: number;
  unblockedAt: number | null;
  minutes: number | null;
  /** ultimul mesaj text dinainte de blocare */
  lastLine?: { author: string; text: string; ts: number };
}

export interface ChatStats {
  isGroup: boolean;
  participants: string[];
  owner: string | null;
  totalMessages: number;
  firstTs: number;
  lastTs: number;
  days: number;
  perPerson: PersonStats[];
  monthly: { month: string; counts: Record<string, number> }[];
  hours: number[];
  nightSharePct: number;
  peakDay: { date: string; count: number } | null;
  blocks: BlockEvent[];
  silences: { from: number; to: number; days: number; breaker: string }[];
  /** perechi (cine răspunde cui), doar pentru grupuri */
  pairs: { from: string; to: string; count: number }[];
}

export const KEYWORDS: Record<string, RegExp> = {
  te_iubesc: /\bte iubesc\b|\bte iub\b|\bti iubesc\b/,
  mi_e_dor: /mi e dor|mi-e dor|imi e dor|dor de tine/,
  scuze: /\bscuze\b|imi pare rau|\bsorry\b|\bsry\b|iarta-ma|iarta ma/,
  te_rog: /\bte rog\b/,
  ok_scurt: /^(ok|okay|okk|k|bine|da|mhm|\.)$/,
  de_ce: /\bde ce\b|\bdc\b/,
  nervi: /nervi|supar|deranj|enervez/,
  despartire: /despart|nu mai vreau sa fim|terminam/,
  haha: /😂|🤣|haha|ahah/,
  inimi: /❤|🥰|😘|💕|🫶|💗|💖|💋/,
};

export function norm(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

const isContent = (m: ChatMessage) =>
  m.kind === "text" || m.kind === "media" || m.kind === "deleted" || m.kind === "call" || m.kind === "missed_call";

function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export function computeStats(chat: ParsedChat, owner: string | null): ChatStats {
  const all = chat.messages;
  const msgs = all.filter(isContent).filter((m) => chat.participants.includes(m.author));
  const isGroup = chat.isGroup;
  const people = chat.participants;
  const initGap = isGroup ? 4 * HOUR : 6 * HOUR;

  const per = new Map<string, PersonStats>();
  const replyTimes = new Map<string, number[]>();
  for (const p of people) {
    per.set(p, {
      name: p, messages: 0, words: 0, avgWords: 0, questions: 0, media: 0, stickers: 0, voiceNotes: 0,
      deleted: 0, callsStarted: 0, callsMissed: 0, initiations: 0, medianReplyMin: null, bursts: 0,
      repliedPct: 0, keywords: Object.fromEntries(Object.keys(KEYWORDS).map((k) => [k, 0])),
    });
    replyTimes.set(p, []);
  }

  let textCount = new Map<string, number>(people.map((p) => [p, 0]));
  for (let k = 0; k < msgs.length; k++) {
    const m = msgs[k];
    const s = per.get(m.author)!;
    s.messages++;
    if (m.kind === "text") {
      const w = m.text.trim().split(/\s+/).filter(Boolean).length;
      s.words += w;
      textCount.set(m.author, (textCount.get(m.author) ?? 0) + 1);
      if (m.text.includes("?")) s.questions++;
      const t = norm(m.text.trim());
      for (const [key, re] of Object.entries(KEYWORDS)) if (re.test(t)) s.keywords[key]++;
    }
    if (m.kind === "media") {
      s.media++;
      if (m.mediaType === "sticker") s.stickers++;
      if (m.mediaType === "audio") s.voiceNotes++;
    }
    if (m.kind === "deleted") s.deleted++;
    if (m.kind === "call") s.callsStarted++;
    if (m.kind === "missed_call") {
      s.callsStarted++;
      s.callsMissed++;
    }
    const prev = msgs[k - 1];
    if (!prev || m.ts - prev.ts >= initGap) s.initiations++;
    if (prev && prev.author !== m.author) {
      const gap = (m.ts - prev.ts) / MIN;
      if (gap <= 720) replyTimes.get(m.author)!.push(gap);
    }
  }
  textCount = textCount;
  for (const p of people) {
    const s = per.get(p)!;
    const tc = textCount.get(p) ?? 0;
    s.avgWords = tc ? Math.round((s.words / tc) * 10) / 10 : 0;
    const med = median(replyTimes.get(p)!);
    s.medianReplyMin = med === null ? null : Math.round(med * 100) / 100;
  }

  // rafale (5+ mesaje la rând, sub 30 min între ele) și rata de răspuns
  const replied = new Map<string, number>(people.map((p) => [p, 0]));
  const blocksCount = new Map<string, number>(people.map((p) => [p, 0]));
  let i = 0;
  while (i < msgs.length) {
    let j = i;
    while (j + 1 < msgs.length && msgs[j + 1].author === msgs[i].author && msgs[j + 1].ts - msgs[j].ts < 30 * MIN) j++;
    const a = msgs[i].author;
    blocksCount.set(a, (blocksCount.get(a) ?? 0) + 1);
    if (j - i + 1 >= 5) per.get(a)!.bursts++;
    const next = msgs[j + 1];
    if (next && next.author !== a && next.ts - msgs[j].ts <= 10 * MIN) replied.set(a, (replied.get(a) ?? 0) + 1);
    i = j + 1;
  }
  for (const p of people) {
    const b = blocksCount.get(p) ?? 0;
    per.get(p)!.repliedPct = b ? Math.round(((replied.get(p) ?? 0) / b) * 1000) / 10 : 0;
  }

  // lunar și ore
  const monthMap = new Map<string, Record<string, number>>();
  const hours = new Array(24).fill(0);
  const dayMap = new Map<string, number>();
  for (const m of msgs) {
    const iso = new Date(m.ts).toISOString();
    const mo = iso.slice(0, 7);
    if (!monthMap.has(mo)) monthMap.set(mo, {});
    const rec = monthMap.get(mo)!;
    rec[m.author] = (rec[m.author] ?? 0) + 1;
    hours[new Date(m.ts).getUTCHours()]++;
    const d = iso.slice(0, 10);
    dayMap.set(d, (dayMap.get(d) ?? 0) + 1);
  }
  const monthly = [...monthMap.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, counts]) => ({ month, counts }));
  const night = hours.slice(0, 5).reduce((a, b) => a + b, 0);
  let peakDay: ChatStats["peakDay"] = null;
  for (const [date, count] of dayMap) if (!peakDay || count > peakDay.count) peakDay = { date, count };

  // blocări (exportatorul a blocat) și cât au durat
  const blocks: BlockEvent[] = [];
  for (let k = 0; k < all.length; k++) {
    const m = all[k];
    if (m.kind !== "block") continue;
    const un = all.slice(k + 1).find((x) => x.kind === "unblock");
    let last: ChatMessage | undefined;
    for (let b = k - 1; b >= 0; b--) if (all[b].kind === "text" && people.includes(all[b].author)) { last = all[b]; break; }
    // blocare+deblocare în aceeași secundă la începutul exportului = artefact
    if (un && un.ts === m.ts && k < 5) continue;
    blocks.push({
      blockedAt: m.ts,
      unblockedAt: un ? un.ts : null,
      minutes: un ? Math.round((un.ts - m.ts) / MIN) : null,
      lastLine: last ? { author: last.author, text: last.text.slice(0, 200), ts: last.ts } : undefined,
    });
  }

  // tăceri de 3+ zile
  const silences: ChatStats["silences"] = [];
  for (let k = 1; k < msgs.length; k++) {
    const gap = msgs[k].ts - msgs[k - 1].ts;
    if (gap >= 3 * DAY) silences.push({ from: msgs[k - 1].ts, to: msgs[k].ts, days: Math.floor(gap / DAY), breaker: msgs[k].author });
  }

  // perechi pentru grupuri
  const pairMap = new Map<string, number>();
  if (isGroup) {
    for (let k = 1; k < msgs.length; k++) {
      const a = msgs[k - 1], b = msgs[k];
      if (a.author !== b.author && b.ts - a.ts <= 10 * MIN) {
        const key = [a.author, b.author].sort().join("\u0000");
        pairMap.set(key, (pairMap.get(key) ?? 0) + 1);
      }
    }
  }
  const pairs = [...pairMap.entries()]
    .map(([k, count]) => { const [from, to] = k.split("\u0000"); return { from, to, count }; })
    .sort((a, b) => b.count - a.count)
    .slice(0, 15);

  const firstTs = msgs[0]?.ts ?? 0;
  const lastTs = msgs[msgs.length - 1]?.ts ?? 0;
  return {
    isGroup,
    participants: people,
    owner,
    totalMessages: msgs.length,
    firstTs,
    lastTs,
    days: Math.max(1, Math.round((lastTs - firstTs) / DAY)),
    perPerson: people.map((p) => per.get(p)!),
    monthly,
    hours,
    nightSharePct: msgs.length ? Math.round((night / msgs.length) * 1000) / 10 : 0,
    peakDay,
    blocks,
    silences,
    pairs,
  };
}
