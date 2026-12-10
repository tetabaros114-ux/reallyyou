// Stocare: Supabase (producție) sau fișiere locale în .data/ (dezvoltare, fără configurare).
import { promises as fs } from "node:fs";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ChatStats } from "../whatsapp/stats";
import type { Preview, Report } from "../ai/schema";
import type { CharacterId } from "../ai/characters";
import type { RelType } from "../ai/report";
import { decrypt, encrypt } from "./crypto";

export type ReportStatus = "preview" | "awaiting_payment" | "paid" | "generating" | "ready" | "failed";
export type Product = "report" | "followup" | "bundle" | "group";

export interface ChatRow {
  id: string;
  /** hash-uri ale tokenurilor de acces (din browser și din linkul trimis pe email) */
  token_hashes: string[];
  owner: string;
  rel_type: RelType;
  is_group: boolean;
  group_name: string | null;
  participants: string[];
  stats: ChatStats;
  email: string | null;
  allow_benchmarks: boolean;
  /** credite rămase din pachetul investigație */
  credits: number;
  created_at: string;
  last_report_at: string | null;
  text_deleted_at: string | null;
}

export interface ReportRow {
  id: string;
  chat_id: string;
  seq: number;
  character: CharacterId;
  question: string | null;
  status: ReportStatus;
  product: Product | null;
  preview: Preview | null;
  content: Report | null;
  error: string | null;
  stripe_session_id: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Store {
  createChat(row: ChatRow, text: string): Promise<void>;
  getChat(id: string): Promise<ChatRow | null>;
  updateChat(id: string, patch: Partial<ChatRow>): Promise<void>;
  readChatText(id: string): Promise<string | null>;
  deleteChatText(id: string): Promise<void>;
  deleteChat(id: string): Promise<void>;
  createReport(row: ReportRow): Promise<void>;
  getReport(id: string): Promise<ReportRow | null>;
  listReports(chatId: string): Promise<ReportRow[]>;
  updateReport(id: string, patch: Partial<ReportRow>): Promise<void>;
  /** trece raportul din `from` în `to` doar dacă e încă în `from` (evită dubla generare) */
  claimReport(id: string, from: ReportStatus[], to: ReportStatus): Promise<boolean>;
  addFeedback(reportId: string, sectionId: string, value: string): Promise<void>;
  addBenchmark(row: Record<string, unknown>): Promise<void>;
  /** chaturi al căror text trebuie șters: neplătite >48h sau >7 zile de la ultimul raport */
  listExpiredChats(now: Date): Promise<string[]>;
}

const nowIso = () => new Date().toISOString();
const H48 = 48 * 3600 * 1000;
const D7 = 7 * 24 * 3600 * 1000;

function isExpired(c: ChatRow, reports: ReportRow[], now: Date): boolean {
  if (c.text_deleted_at) return false;
  const anyPaid = reports.some((r) => r.paid_at);
  if (!anyPaid) return now.getTime() - Date.parse(c.created_at) > H48;
  const last = Date.parse(c.last_report_at ?? c.created_at);
  return now.getTime() - last > D7;
}

/* ------------------------------ local ------------------------------ */

class LocalStore implements Store {
  private dir = path.join(process.cwd(), ".data");
  private dbFile = path.join(this.dir, "db.json");
  private async load(): Promise<{ chats: ChatRow[]; reports: ReportRow[]; feedback: unknown[]; benchmarks: unknown[] }> {
    try {
      return JSON.parse(await fs.readFile(this.dbFile, "utf8"));
    } catch {
      return { chats: [], reports: [], feedback: [], benchmarks: [] };
    }
  }
  private async save(db: Awaited<ReturnType<LocalStore["load"]>>) {
    await fs.mkdir(path.join(this.dir, "chats"), { recursive: true });
    await fs.writeFile(this.dbFile, JSON.stringify(db));
  }
  private textPath(id: string) {
    return path.join(this.dir, "chats", `${id}.bin`);
  }
  async createChat(row: ChatRow, text: string) {
    const db = await this.load();
    db.chats.push(row);
    await this.save(db);
    await fs.writeFile(this.textPath(row.id), encrypt(text));
  }
  async getChat(id: string) {
    return (await this.load()).chats.find((c) => c.id === id) ?? null;
  }
  async updateChat(id: string, patch: Partial<ChatRow>) {
    const db = await this.load();
    const c = db.chats.find((x) => x.id === id);
    if (c) Object.assign(c, patch);
    await this.save(db);
  }
  async readChatText(id: string) {
    try {
      return decrypt(await fs.readFile(this.textPath(id)));
    } catch {
      return null;
    }
  }
  async deleteChatText(id: string) {
    await fs.rm(this.textPath(id), { force: true });
    await this.updateChat(id, { text_deleted_at: nowIso() });
  }
  async deleteChat(id: string) {
    await fs.rm(this.textPath(id), { force: true });
    const db = await this.load();
    db.chats = db.chats.filter((c) => c.id !== id);
    db.reports = db.reports.filter((r) => r.chat_id !== id);
    await this.save(db);
  }
  async createReport(row: ReportRow) {
    const db = await this.load();
    db.reports.push(row);
    await this.save(db);
  }
  async getReport(id: string) {
    return (await this.load()).reports.find((r) => r.id === id) ?? null;
  }
  async listReports(chatId: string) {
    return (await this.load()).reports.filter((r) => r.chat_id === chatId).sort((a, b) => a.seq - b.seq);
  }
  async updateReport(id: string, patch: Partial<ReportRow>) {
    const db = await this.load();
    const r = db.reports.find((x) => x.id === id);
    if (r) Object.assign(r, patch, { updated_at: nowIso() });
    await this.save(db);
  }
  async claimReport(id: string, from: ReportStatus[], to: ReportStatus) {
    const db = await this.load();
    const r = db.reports.find((x) => x.id === id);
    if (!r || !from.includes(r.status)) return false;
    r.status = to;
    r.updated_at = nowIso();
    await this.save(db);
    return true;
  }
  async addFeedback(reportId: string, sectionId: string, value: string) {
    const db = await this.load();
    db.feedback.push({ reportId, sectionId, value, at: nowIso() });
    await this.save(db);
  }
  async addBenchmark(row: Record<string, unknown>) {
    const db = await this.load();
    db.benchmarks.push(row);
    await this.save(db);
  }
  async listExpiredChats(now: Date) {
    const db = await this.load();
    return db.chats.filter((c) => isExpired(c, db.reports.filter((r) => r.chat_id === c.id), now)).map((c) => c.id);
  }
}

/* ----------------------------- supabase ----------------------------- */

class SupabaseStore implements Store {
  private db: SupabaseClient;
  private bucket = "chats";
  constructor(url: string, key: string) {
    this.db = createClient(url, key, { auth: { persistSession: false } });
  }
  private async ok<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
    const { data, error } = await p;
    if (error) throw new Error(error.message);
    return data;
  }
  async createChat(row: ChatRow, text: string) {
    await this.ok(this.db.storage.from(this.bucket).upload(`${row.id}.bin`, encrypt(text), { contentType: "application/octet-stream", upsert: true }));
    await this.ok(this.db.from("chats").insert(row));
  }
  async getChat(id: string) {
    return (await this.ok(this.db.from("chats").select("*").eq("id", id).maybeSingle())) as ChatRow | null;
  }
  async updateChat(id: string, patch: Partial<ChatRow>) {
    await this.ok(this.db.from("chats").update(patch).eq("id", id));
  }
  async readChatText(id: string) {
    const { data, error } = await this.db.storage.from(this.bucket).download(`${id}.bin`);
    if (error || !data) return null;
    return decrypt(Buffer.from(await data.arrayBuffer()));
  }
  async deleteChatText(id: string) {
    await this.db.storage.from(this.bucket).remove([`${id}.bin`]);
    await this.updateChat(id, { text_deleted_at: nowIso() });
  }
  async deleteChat(id: string) {
    await this.db.storage.from(this.bucket).remove([`${id}.bin`]);
    await this.ok(this.db.from("chats").delete().eq("id", id)); // rapoartele se șterg în cascadă
  }
  async createReport(row: ReportRow) {
    await this.ok(this.db.from("reports").insert(row));
  }
  async getReport(id: string) {
    return (await this.ok(this.db.from("reports").select("*").eq("id", id).maybeSingle())) as ReportRow | null;
  }
  async listReports(chatId: string) {
    return (await this.ok(this.db.from("reports").select("*").eq("chat_id", chatId).order("seq"))) as ReportRow[];
  }
  async updateReport(id: string, patch: Partial<ReportRow>) {
    await this.ok(this.db.from("reports").update({ ...patch, updated_at: nowIso() }).eq("id", id));
  }
  async claimReport(id: string, from: ReportStatus[], to: ReportStatus) {
    const rows = await this.ok(
      this.db.from("reports").update({ status: to, updated_at: nowIso() }).eq("id", id).in("status", from).select("id"),
    );
    return Array.isArray(rows) && rows.length === 1;
  }
  async addFeedback(reportId: string, sectionId: string, value: string) {
    await this.ok(this.db.from("feedback").insert({ report_id: reportId, section_id: sectionId, value }));
  }
  async addBenchmark(row: Record<string, unknown>) {
    await this.ok(this.db.from("benchmarks").insert(row));
  }
  async listExpiredChats(now: Date) {
    const chats = (await this.ok(this.db.from("chats").select("*").is("text_deleted_at", null))) as ChatRow[];
    const out: string[] = [];
    for (const c of chats) {
      const reports = await this.listReports(c.id);
      if (isExpired(c, reports, now)) out.push(c.id);
    }
    return out;
  }
}

let cached: Store | null = null;
export function store(): Store {
  if (cached) return cached;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  cached = url && key ? new SupabaseStore(url, key) : new LocalStore();
  return cached;
}
