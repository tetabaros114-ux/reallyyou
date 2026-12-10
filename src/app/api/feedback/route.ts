import { store } from "@/lib/server/store";
import { canAccess, fail, json } from "@/lib/server/access";

const VALUES = ["adevarat", "nu_e_asa", "m_a_ajutat"];

export async function POST(req: Request) {
  const body = await req.json();
  const s = store();
  const report = await s.getReport(String(body.reportId ?? ""));
  if (!report) return fail("Raportul nu există.", 404);
  const chat = await s.getChat(report.chat_id);
  if (!chat || !(await canAccess(req, chat))) return fail("Nu ai acces.", 404);
  const value = String(body.value ?? "");
  if (!VALUES.includes(value)) return fail("Valoare invalidă.");
  await s.addFeedback(report.id, String(body.sectionId ?? "").slice(0, 40), value);
  return json({ ok: true });
}
