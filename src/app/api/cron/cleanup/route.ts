import { store } from "@/lib/server/store";

/** Rulat zilnic (vercel.json). Șterge textul chaturilor: neplătite după 48h, plătite la 7 zile după ultimul raport. */
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new Response("unauthorized", { status: 401 });
  const s = store();
  const expired = await s.listExpiredChats(new Date());
  for (const id of expired) await s.deleteChatText(id);
  return Response.json({ deleted: expired.length });
}
