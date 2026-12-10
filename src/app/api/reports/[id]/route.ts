import { store } from "@/lib/server/store";
import { canAccess, fail, json, rememberAccess } from "@/lib/server/access";
import { publicView } from "@/lib/server/service";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const s = store();
  const report = await s.getReport(id);
  if (!report) return fail("Raportul nu există.", 404);
  const chat = await s.getChat(report.chat_id);
  if (!chat || !(await canAccess(req, chat))) return fail("Nu ai acces la acest raport.", 404);
  // cine vine din linkul din email primește și cookie, ca să nu mai aibă nevoie de link
  const key = req.headers.get("x-ry-key");
  if (key) await rememberAccess(chat.id, key);
  return json(publicView(chat, report, await s.listReports(chat.id)));
}
