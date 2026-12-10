// Parser pentru exporturile WhatsApp (.txt), formatele iOS și Android.
// Rulează identic în browser și pe server (fără dependențe).

export type MessageKind =
  | "text"
  | "media"
  | "deleted"
  | "call"
  | "missed_call"
  | "block"
  | "unblock"
  | "system";

export interface ChatMessage {
  /** index în chat */
  i: number;
  /** timestamp în ms (ora locală a exportului, tratată ca UTC) */
  ts: number;
  author: string;
  text: string;
  kind: MessageKind;
  mediaType?: "image" | "video" | "audio" | "sticker" | "gif" | "document" | "other";
  edited?: boolean;
  /** durata apelului în minute, dacă e un apel */
  callMinutes?: number;
}

export interface ParsedChat {
  messages: ChatMessage[];
  participants: string[];
  format: "ios" | "android" | "unknown";
  isGroup: boolean;
  groupName?: string;
}

const INVISIBLE = /[‎‏‪-‮⁦-⁩﻿]/g;
const NBSP = /[  ]/g;

// [12.07.2025, 21:03:44] Nume: text   |  [7/12/25, 9:03:44 PM] Nume: text
const IOS_LINE =
  /^\[(\d{1,4})[./-](\d{1,2})[./-](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp]\.?\s?[Mm]\.?)?\]\s(.*)$/;
// 12.07.2025, 21:03 - Nume: text  |  7/12/25, 9:03 PM - Nume: text
const ANDROID_LINE =
  /^(\d{1,4})[./-](\d{1,2})[./-](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp]\.?\s?[Mm]\.?)?\s[-–]\s(.*)$/;

// Mesaje de sistem. Ancorate, ca să nu prindă mesaje normale („mama a adăugat sare”).
const SYSTEM_PATTERNS: RegExp[] = [
  /end-to-end encrypted|criptate integral|criptate end-to-end/i,
  /^(You|.{1,60}?) created (this )?group\b|^(Ai|.{1,60}?) a creat grupul\b/i,
  /^(You|.{1,60}?) added (you|.{1,60})$|^.{1,60}? (te-a|v-a) adăugat\.?$|^.{1,60}? (a adăugat-o|l-a adăugat|i-a adăugat) pe .{1,60}$/i,
  /^(You|.{1,60}?) left$|^.{1,60}? a ieșit$|^Ai ieșit$/i,
  /^(You|.{1,60}?) removed (you|.{1,60})$|^.{1,60}? (te-a eliminat|a eliminat-o pe|l-a eliminat pe|i-a eliminat pe)/i,
  /^(You|.{1,60}?) changed (the group|this group|the subject|their phone|the group description|the group icon|the settings)/i,
  /^.{1,60}? a schimbat (descrierea|subiectul|numele|imaginea|setările)/i,
  /^(You|.{1,60}?) joined using|^.{1,60}? s-a alăturat folosind/i,
  /^(You|.{1,60}?) pinned a message$|^.{1,60}? a fixat un mesaj$/i,
  /disappearing messages|mesajele temporare/i,
  /security code (changed|with)|codul de securitate/i,
  /^.{1,60}? is a contact\.?$|este o persoană de contact/i,
  /turned (on|off) admin approval/i,
];

const MEDIA_PATTERNS: [RegExp, ChatMessage["mediaType"]][] = [
  [/image omitted|imagine omisă|<attached: .*\.(jpe?g|png|webp|heic)>/i, "image"],
  [/video omitted|videoclip omis|<attached: .*\.(mp4|mov)>/i, "video"],
  [/audio omitted|audio omis|<attached: .*\.(opus|m4a|mp3|ogg)>/i, "audio"],
  [/sticker omitted|autocolant omis|<attached: .*\.webp>/i, "sticker"],
  [/GIF omitted|GIF omis/i, "gif"],
  [/document omitted|document omis|<attached: .*\.(pdf|docx?|xlsx?|pptx?|zip)>/i, "document"],
  [/<Media omitted>|<Media omisă>|<attached: /i, "other"],
];

const DELETED = /^(This message was deleted\.?|You deleted this message\.?|Acest mesaj a fost șters\.?|Ați șters acest mesaj\.?)$/i;
const EDITED = /\s*<(This message was edited|Acest mesaj a fost editat)>\s*$/i;
const CALL = /^(Missed (voice|video) call|Voice call|Video call|No answer|Apel (vocal|video)( ratat)?|Niciun răspuns)/i;

function normalizeLine(line: string): string {
  return line.replace(INVISIBLE, "").replace(NBSP, " ").replace(/\r$/, "");
}

interface RawHead {
  a: number;
  b: number;
  c: number;
  h: number;
  m: number;
  s: number;
  ampm?: string;
  rest: string;
  format: "ios" | "android";
}

function matchHead(line: string): RawHead | null {
  let m = IOS_LINE.exec(line);
  let format: "ios" | "android" = "ios";
  if (!m) {
    m = ANDROID_LINE.exec(line);
    format = "android";
  }
  if (!m) return null;
  return {
    a: Number(m[1]),
    b: Number(m[2]),
    c: Number(m[3]),
    h: Number(m[4]),
    m: Number(m[5]),
    s: m[6] ? Number(m[6]) : 0,
    ampm: m[7],
    rest: m[8],
    format,
  };
}

/** Decide ordinea datei: zi-lună-an (implicit RO), lună-zi-an sau an-lună-zi. */
function detectDateOrder(heads: RawHead[]): "dmy" | "mdy" | "ymd" {
  if (heads.some((h) => h.a > 31)) return "ymd";
  let firstOver12 = false;
  let secondOver12 = false;
  for (const h of heads) {
    if (h.a > 12) firstOver12 = true;
    if (h.b > 12) secondOver12 = true;
  }
  if (secondOver12 && !firstOver12) return "mdy";
  return "dmy";
}

function toTs(h: RawHead, order: "dmy" | "mdy" | "ymd"): number {
  let day: number, month: number, year: number;
  if (order === "ymd") [year, month, day] = [h.a, h.b, h.c];
  else if (order === "mdy") [month, day, year] = [h.a, h.b, h.c];
  else [day, month, year] = [h.a, h.b, h.c];
  if (year < 100) year += 2000;
  let hour = h.h;
  if (h.ampm) {
    const pm = /p/i.test(h.ampm);
    if (pm && hour < 12) hour += 12;
    if (!pm && hour === 12) hour = 0;
  }
  return Date.UTC(year, month - 1, day, hour, h.m, h.s);
}

function classify(text: string): Pick<ChatMessage, "kind" | "mediaType" | "callMinutes"> {
  const t = text.trim();
  if (/^You blocked this (person|contact)|^Ai blocat această persoană/i.test(t)) return { kind: "block" };
  if (/^You unblocked this (person|contact)|^Ai deblocat această persoană/i.test(t)) return { kind: "unblock" };
  if (DELETED.test(t)) return { kind: "deleted" };
  if (CALL.test(t)) {
    const missed = /missed|no answer|ratat|niciun răspuns/i.test(t);
    const dur = /(\d+)\s*(hr|h|oră|ore)/i.exec(t);
    const min = /(\d+)\s*(min)/i.exec(t);
    const minutes = (dur ? Number(dur[1]) * 60 : 0) + (min ? Number(min[1]) : 0);
    return { kind: missed ? "missed_call" : "call", callMinutes: minutes || undefined };
  }
  for (const [re, type] of MEDIA_PATTERNS) if (re.test(t)) return { kind: "media", mediaType: type };
  return { kind: "text" };
}

export function parseWhatsApp(raw: string): ParsedChat {
  const lines = raw.split("\n").map(normalizeLine);
  const heads: (RawHead | null)[] = lines.map(matchHead);
  const valid = heads.filter((h): h is RawHead => h !== null);
  const order = detectDateOrder(valid);
  const iosCount = valid.filter((h) => h.format === "ios").length;
  const format: ParsedChat["format"] = valid.length === 0 ? "unknown" : iosCount >= valid.length / 2 ? "ios" : "android";

  const messages: ChatMessage[] = [];
  let groupName: string | undefined;

  for (let li = 0; li < lines.length; li++) {
    const h = heads[li];
    if (!h) {
      // continuare a mesajului precedent (mesaj pe mai multe rânduri)
      if (messages.length && lines[li].length) messages[messages.length - 1].text += "\n" + lines[li];
      continue;
    }
    const ts = toTs(h, order);
    const colon = h.rest.indexOf(": ");
    let author = "";
    let text = h.rest;
    if (colon > 0 && colon < 80) {
      author = h.rest.slice(0, colon).trim();
      text = h.rest.slice(colon + 2);
    }
    let edited = false;
    if (EDITED.test(text)) {
      edited = true;
      text = text.replace(EDITED, "");
    }
    const isSystem = !author || SYSTEM_PATTERNS.some((re) => re.test(text));
    if (!author && /created group "(.+)"/i.test(text)) groupName = /created group "(.+)"/i.exec(text)?.[1];
    const cls = classify(text);
    messages.push({
      i: messages.length,
      ts,
      author: author || "__system__",
      text,
      kind: cls.kind === "block" || cls.kind === "unblock" ? cls.kind : isSystem ? "system" : cls.kind,
      mediaType: cls.mediaType,
      callMinutes: cls.callMinutes,
      edited: edited || undefined,
    });
  }

  // În exporturile iOS, primul "autor" e adesea chiar numele grupului (mesajele de sistem).
  const counts = new Map<string, number>();
  for (const m of messages) {
    if (m.kind === "system" || m.kind === "block" || m.kind === "unblock" || m.author === "__system__") continue;
    counts.set(m.author, (counts.get(m.author) ?? 0) + 1);
  }
  const systemAuthors = new Set(
    messages.filter((m) => m.kind === "system" && m.author !== "__system__").map((m) => m.author),
  );
  for (const a of systemAuthors) {
    // un autor care apare DOAR în mesaje de sistem e numele grupului
    if (!counts.has(a)) groupName = groupName ?? a;
  }
  const participants = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name);

  return { messages, participants, format, isGroup: participants.length > 2, groupName };
}

/** Linie compactă pentru prompturi: [2025-07-07 16:13] Nume: text */
export function formatLine(m: ChatMessage, maxLen = 600): string {
  const d = new Date(m.ts).toISOString();
  let text = m.text.replace(/\n/g, " / ");
  if (text.length > maxLen) text = text.slice(0, maxLen) + "…";
  const tag =
    m.kind === "media" ? `[${m.mediaType ?? "media"}]` :
    m.kind === "deleted" ? "[mesaj șters]" :
    m.kind === "call" ? `[apel${m.callMinutes ? ` ${m.callMinutes} min` : ""}]` :
    m.kind === "missed_call" ? "[apel ratat]" :
    m.kind === "block" ? "[EXPORTATORUL A BLOCAT CONVERSAȚIA]" :
    m.kind === "unblock" ? "[EXPORTATORUL A DEBLOCAT CONVERSAȚIA]" :
    m.kind === "system" ? "[sistem]" : "";
  return `[${d.slice(0, 10)} ${d.slice(11, 16)}] ${m.author}: ${tag ? tag + " " : ""}${m.kind === "text" ? text : m.kind === "system" ? text : ""}`.trimEnd();
}
