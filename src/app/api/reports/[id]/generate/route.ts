import { store } from "@/lib/server/store";
import { canAccess, fail, json } from "@/lib/server/access";
import { generateReport, publicView, UserError } from "@/lib/server/service";

export const maxDuration = 300;

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const s = store();
  const report = await s.getReport(id);
  if (!report) return fail("Raportul nu există.", 404);
  const chat = await s.getChat(report.chat_id);
  if (!chat || !(await canAccess(req, chat))) return fail("Nu ai acces.", 404);
  try {
    const out = await generateReport(id);
    return json(publicView((await s.getChat(chat.id))!, out, await s.listReports(chat.id)));
  } catch (e) {
    if (e instanceof UserError) return fail(e.message, e.status);
    console.error(e);
    return fail("Ceva n-a mers.", 500);
  }
}
