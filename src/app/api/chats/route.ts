import { gunzipSync } from "node:zlib";
import { createChat, UserError } from "@/lib/server/service";
import { fail, json, rememberAccess } from "@/lib/server/access";

export const maxDuration = 120;

/**
 * Corpul cererii = textul chatului comprimat gzip în browser (încape sub limita de 4,5 MB a funcțiilor Vercel).
 * Metadatele vin în header-ul `x-ry-meta`, JSON în base64url.
 */
export async function POST(req: Request) {
  try {
    const metaRaw = req.headers.get("x-ry-meta");
    if (!metaRaw) return fail("Lipsesc datele formularului.");
    const meta = JSON.parse(Buffer.from(metaRaw, "base64url").toString("utf8"));
    if (!meta?.consent?.adult || !meta?.consent?.sensitive)
      return fail("Ai nevoie de 18 ani și de acordul pentru prelucrarea chatului.");
    const gz = Buffer.from(await req.arrayBuffer());
    if (gz.length > 4.4 * 1024 * 1024) return fail("Chatul e prea mare. Exportă-l fără media.", 413);
    const text = gunzipSync(gz, { maxOutputLength: 26 * 1024 * 1024 }).toString("utf8");
    const out = await createChat({
      text,
      owner: String(meta.owner ?? ""),
      relType: String(meta.relType ?? "cuplu"),
      groupName: meta.groupName ? String(meta.groupName).slice(0, 80) : undefined,
      allowBenchmarks: !!meta.consent?.benchmarks,
    });
    await rememberAccess(out.chatId, out.token);
    return json({ chatId: out.chatId, reportId: out.reportId });
  } catch (e) {
    if (e instanceof UserError) return fail(e.message, e.status);
    console.error(e);
    return fail("Ceva n-a mers. Încearcă din nou.", 500);
  }
}
