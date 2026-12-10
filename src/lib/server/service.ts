// Logica de business, folosită de rutele API.
import { parseWhatsApp } from "../whatsapp/parse";
import { computeStats } from "../whatsapp/stats";
import { generateFullReport, generatePreview, type RelType } from "../ai/report";
import { CHARACTERS, type CharacterId } from "../ai/characters";
import { hashToken, newId, newToken } from "./crypto";
import { PRODUCTS } from "./pricing";
import { store, type ChatRow, type Product, type ReportRow } from "./store";
import { sendReportLink } from "./email";

export const MAX_CHAT_BYTES = 25 * 1024 * 1024;
const REL_TYPES: RelType[] = ["cuplu", "fost", "crush", "prieteni", "familie", "grup"];

export class UserError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

const now = () => new Date().toISOString();

export async function createChat(input: {
  text: string;
  owner: string;
  relType: string;
  groupName?: string;
  allowBenchmarks?: boolean;
}): Promise<{ chatId: string; reportId: string; token: string }> {
  if (!input.text || input.text.length < 50) throw new UserError("Fișierul pare gol. Exportă chatul din nou, fără media.");
  if (Buffer.byteLength(input.text) > MAX_CHAT_BYTES) throw new UserError("Chatul e prea mare (maxim 25 MB de text).");
  const chat = parseWhatsApp(input.text);
  if (chat.messages.length < 30 || chat.participants.length < 2)
    throw new UserError("N-am putut citi chatul. Folosește „Exportă chatul” din WhatsApp, fără media.");
  if (!chat.participants.includes(input.owner)) throw new UserError("Alege-te din lista de persoane din chat.");
  const relType = (chat.isGroup ? "grup" : REL_TYPES.includes(input.relType as RelType) ? input.relType : "cuplu") as RelType;
  const stats = computeStats(chat, input.owner);

  const token = newToken();
  const chatRow: ChatRow = {
    id: newId(),
    token_hashes: [hashToken(token)],
    owner: input.owner,
    rel_type: relType,
    is_group: chat.isGroup,
    group_name: input.groupName ?? chat.groupName ?? null,
    participants: chat.participants,
    stats,
    email: null,
    allow_benchmarks: !!input.allowBenchmarks,
    credits: 0,
    created_at: now(),
    last_report_at: null,
    text_deleted_at: null,
  };
  const s = store();
  await s.createChat(chatRow, input.text);

  const character: CharacterId = chat.isGroup ? "99plus" : "telefonul";
  const report: ReportRow = {
    id: newId(),
    chat_id: chatRow.id,
    seq: 1,
    character,
    question: null,
    status: "preview",
    product: chat.isGroup ? "group" : "report",
    preview: null,
    content: null,
    error: null,
    stripe_session_id: null,
    paid_at: null,
    created_at: now(),
    updated_at: now(),
  };
  await s.createReport(report);

  try {
    const preview = await generatePreview({ chat, stats, owner: input.owner, relType, character });
    await s.updateReport(report.id, { preview });
  } catch (e) {
    console.error("preview", e);
    await s.updateReport(report.id, { error: "Previzualizarea n-a putut fi generată. Încearcă din nou." });
  }

  if (chatRow.allow_benchmarks) {
    // doar numere, fără text și fără nume
    const [a, b] = stats.perPerson;
    await s.addBenchmark({
      rel_type: relType,
      is_group: chat.isGroup,
      days: stats.days,
      messages: stats.totalMessages,
      participants: stats.participants.length,
      init_ratio: a && b ? Math.round((a.initiations / Math.max(1, a.initiations + b.initiations)) * 100) / 100 : null,
      median_reply_min: a?.medianReplyMin ?? null,
      night_share_pct: stats.nightSharePct,
    }).catch(() => {});
  }
  return { chatId: chatRow.id, reportId: report.id, token };
}

/** Marchează un raport ca plătit (din webhook-ul Stripe sau din modul demo). */
export async function markPaid(reportId: string, opts: { product: Product; email?: string | null; sessionId?: string }) {
  const s = store();
  const report = await s.getReport(reportId);
  if (!report) return;
  const claimed = await s.claimReport(reportId, ["preview", "awaiting_payment", "failed"], "paid");
  if (!claimed) return; // deja plătit (webhook repetat)
  await s.updateReport(reportId, { paid_at: now(), product: opts.product, stripe_session_id: opts.sessionId ?? null, error: null });
  const chat = await s.getChat(report.chat_id);
  if (!chat) return;
  const patch: Partial<ChatRow> = {};
  if (opts.product === "bundle") patch.credits = chat.credits + PRODUCTS.bundle.credits;
  if (opts.email) {
    patch.email = opts.email;
    const emailToken = newToken();
    patch.token_hashes = [...chat.token_hashes, hashToken(emailToken)];
    await s.updateChat(chat.id, patch);
    await sendReportLink(opts.email, reportId, emailToken).catch((e) => console.error("email", e));
    return;
  }
  if (Object.keys(patch).length) await s.updateChat(chat.id, patch);
}

/** Generează raportul complet după plată. Idempotent: un singur generator la un moment dat. */
export async function generateReport(reportId: string): Promise<ReportRow> {
  const s = store();
  const report = await s.getReport(reportId);
  if (!report) throw new UserError("Raportul nu există.", 404);
  if (report.status === "ready") return report;
  if (!report.paid_at) throw new UserError("Raportul nu e plătit.", 402);
  const claimed = await s.claimReport(reportId, ["paid", "failed"], "generating");
  if (!claimed) return (await s.getReport(reportId))!;

  try {
    const chatRow = await s.getChat(report.chat_id);
    if (!chatRow) throw new UserError("Chatul nu mai există.", 404);
    const text = await s.readChatText(chatRow.id);
    if (!text) throw new UserError("Chatul a fost șters după termenul de 7 zile. Încarcă-l din nou pentru un raport nou.", 410);
    const chat = parseWhatsApp(text);
    const stats = computeStats(chat, chatRow.owner);
    const previous = (await s.listReports(chatRow.id)).filter((r) => r.seq < report.seq && r.content).at(-1);
    const content = await generateFullReport({
      chat,
      stats,
      owner: chatRow.owner,
      relType: chatRow.rel_type,
      character: report.character,
      question: report.question ?? undefined,
      previousVerdict: previous?.content?.verdict.headline,
    });
    await s.updateReport(reportId, { content, status: "ready", error: null });
    await s.updateChat(chatRow.id, { last_report_at: now() });
  } catch (e) {
    const msg = e instanceof UserError ? e.message : "Generarea a eșuat. Apasă „Încearcă din nou”; nu plătești încă o dată.";
    console.error("generate", e);
    await s.updateReport(reportId, { status: "failed", error: msg });
  }
  return (await s.getReport(reportId))!;
}

/** Creează un raport următor. Folosește un credit din pachet dacă există. */
export async function createFollowup(chatId: string, question: string, character: CharacterId) {
  const s = store();
  const chat = await s.getChat(chatId);
  if (!chat) throw new UserError("Chatul nu există.", 404);
  if (chat.text_deleted_at) throw new UserError("Chatul a fost șters după 7 zile. Încarcă-l din nou.", 410);
  const q = question.trim().slice(0, 300);
  if (q.length < 5) throw new UserError("Scrie o întrebare.");
  const reports = await s.listReports(chatId);
  const seq = reports.length + 1;
  const ch = CHARACTERS[character];
  if (!ch || ch.unlocksAt > seq || (chat.is_group && !ch.forGroups)) throw new UserError("Personajul ăsta nu e disponibil încă.");
  const row: ReportRow = {
    id: newId(),
    chat_id: chatId,
    seq,
    character,
    question: q,
    status: "awaiting_payment",
    product: "followup",
    preview: null,
    content: null,
    error: null,
    stripe_session_id: null,
    paid_at: null,
    created_at: now(),
    updated_at: now(),
  };
  await s.createReport(row);
  if (chat.credits > 0) {
    await s.updateChat(chatId, { credits: chat.credits - 1 });
    await s.updateReport(row.id, { status: "paid", paid_at: now() });
    return { reportId: row.id, paid: true };
  }
  return { reportId: row.id, paid: false };
}

/** Ce vede browserul: fără tokenuri, fără textul chatului. */
export function publicView(chat: ChatRow, report: ReportRow, all: ReportRow[]) {
  const paid = !!report.paid_at;
  return {
    report: {
      id: report.id,
      seq: report.seq,
      character: report.character,
      question: report.question,
      status: report.status,
      product: report.product,
      preview: report.preview,
      content: paid ? report.content : null,
      error: report.error,
      paid,
    },
    chat: {
      id: chat.id,
      owner: chat.owner,
      relType: chat.rel_type,
      isGroup: chat.is_group,
      groupName: chat.group_name,
      participants: chat.participants,
      stats: chat.stats,
      credits: chat.credits,
      textAvailable: !chat.text_deleted_at,
    },
    reports: all.map((r) => ({ id: r.id, seq: r.seq, character: r.character, question: r.question, status: r.status, paid: !!r.paid_at })),
  };
}
