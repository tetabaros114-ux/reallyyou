import { store } from "@/lib/server/store";
import { canAccess, fail, json } from "@/lib/server/access";

/** Șterge chatul și toate rapoartele lui. */
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const chat = await store().getChat(id);
  if (!chat || !(await canAccess(req, chat))) return fail("Nu ai acces.", 404);
  await store().deleteChat(id);
  return json({ deleted: true });
}
