// Acces unic la modele prin OpenRouter. Fără cheie => mod demo (vezi mock.ts).

export const MODELS = {
  /** model ieftin cu context lung: citește tot chatul */
  reader: process.env.MODEL_READER ?? "google/gemini-3.6-flash",
  /** modelul care scrie în vocea personajului */
  writer: process.env.MODEL_WRITER ?? "anthropic/claude-sonnet-5",
  /** previzualizarea (scurtă) */
  preview: process.env.MODEL_PREVIEW ?? process.env.MODEL_WRITER ?? "anthropic/claude-sonnet-5",
};

export const isDemoMode = () => !process.env.OPENROUTER_API_KEY;

interface CallOpts {
  model: string;
  system: string;
  user: string;
  maxTokens?: number;
  temperature?: number;
}

export interface LlmResult {
  text: string;
  usage?: { prompt_tokens?: number; completion_tokens?: number; cost?: number };
}

export async function callLlm({ model, system, user, maxTokens = 6000, temperature = 0.7 }: CallOpts): Promise<LlmResult> {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL ?? "https://reallyyou.ro",
      "X-Title": "ReallyYou?",
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      temperature,
      response_format: { type: "json_object" },
      // datele nu sunt folosite pentru antrenare: doar furnizori fără reținere
      provider: { data_collection: "deny" },
      usage: { include: true },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  if (!res.ok) throw new Error(`LLM ${model} a răspuns ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  return { text: data.choices?.[0]?.message?.content ?? "", usage: data.usage };
}

/** Scoate primul obiect JSON dintr-un răspuns (tolerant la ```json ... ```). */
export function extractJson(text: string): unknown {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("Răspunsul modelului nu conține JSON.");
  return JSON.parse(body.slice(start, end + 1));
}

/** Apelează modelul și validează JSON-ul; o singură reîncercare dacă iese invalid. */
export async function callJson<T>(opts: CallOpts, parse: (v: unknown) => T): Promise<{ value: T; usage?: LlmResult["usage"] }> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await callLlm(
      attempt === 0 ? opts : { ...opts, user: opts.user + "\n\nATENȚIE: răspunsul anterior nu a fost JSON valid. Răspunde DOAR cu obiectul JSON cerut." },
    );
    try {
      return { value: parse(extractJson(r.text)), usage: r.usage };
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}
