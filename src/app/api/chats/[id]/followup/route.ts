import { store } from "@/lib/server/store";
import { canAccess, fail, json } from "@/lib/server/access";
import { createFollowup, UserError } from "@/lib/server/service";
import type { CharacterId } from "@/lib/ai/characters";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const chat = await store().getChat(id);
  if (!chat || !(await canAccess(req, chat))) return fail("Nu ai acces.", 404);
  try {
    const body = await req.json();
    const out = await createFollowup(id, String(body.question ?? ""), String(body.character ?? "telefonul") as CharacterId);
    return json(out);
  } catch (e) {
    if (e instanceof UserError) return fail(e.message, e.status);
    console.error(e);
    return fail("Ceva n-a mers.", 500);
  }
}
