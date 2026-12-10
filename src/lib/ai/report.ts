// Generarea rapoartelor: previzualizare (ieftină) și raport complet (în doi pași).
import type { ParsedChat } from "../whatsapp/parse";
import type { ChatStats } from "../whatsapp/stats";
import { fullTranscript, selectExcerpts } from "../whatsapp/select";
import { CHARACTERS, SHARED_RULES, type CharacterId } from "./characters";
import { callJson, isDemoMode, MODELS } from "./llm";
import { DossierSchema, PreviewSchema, ReportSchema, type Dossier, type Preview, type Report } from "./schema";
import { QuoteIndex, verifyReport } from "./verify";
import { mockPreview, mockReport } from "./mock";

export type RelType = "cuplu" | "fost" | "crush" | "prieteni" | "familie" | "grup";

export interface ReportInput {
  chat: ParsedChat;
  stats: ChatStats;
  owner: string;
  relType: RelType;
  character: CharacterId;
  question?: string;
  /** verdictul raportului anterior, pentru continuitate între rapoarte */
  previousVerdict?: string;
}

const REL_LABEL: Record<RelType, string> = {
  cuplu: "un cuplu (relație actuală)",
  fost: "foști parteneri",
  crush: "un crush / început de relație",
  prieteni: "prieteni",
  familie: "familie",
  grup: "un grup de prieteni",
};

const day = (ts: number) => new Date(ts).toISOString().slice(0, 10);

export function statsBrief(s: ChatStats, owner: string): string {
  const lines: string[] = [];
  lines.push(`Perioada: ${day(s.firstTs)} → ${day(s.lastTs)} (${s.days} zile), ${s.totalMessages} mesaje.`);
  lines.push(`Utilizatorul (cel care a exportat chatul) este: ${owner}.`);
  for (const p of s.perPerson.slice(0, 12)) {
    const k = p.keywords;
    lines.push(
      `- ${p.name}${p.name === owner ? " (UTILIZATORUL)" : ""}: ${p.messages} mesaje, ${p.initiations} conversații începute, ` +
        `răspuns median ${p.medianReplyMin ?? "?"} min, ${p.questions} întrebări, ${p.bursts} rafale de 5+ mesaje, ` +
        `${p.callsStarted} apeluri pornite (${p.callsMissed} fără răspuns), primește răspuns în 10 min la ${p.repliedPct}% din mesaje, ` +
        `„te iubesc” ${k.te_iubesc}, „mi-e dor” ${k.mi_e_dor}, scuze ${k.scuze}, „te rog” ${k.te_rog}, răspunsuri seci („ok”, „.”) ${k.ok_scurt}, „de ce” ${k.de_ce}, inimi ${k.inimi}.`,
    );
  }
  if (s.blocks.length)
    lines.push(
      `Blocări făcute de UTILIZATOR: ${s.blocks.length}. ` +
        s.blocks.map((b) => `${day(b.blockedAt)} (deblocat după ${b.minutes ?? "?"} min)`).join("; "),
    );
  if (s.silences.length) lines.push(`Tăceri de 3+ zile: ${s.silences.slice(0, 10).map((x) => `${day(x.from)} → ${day(x.to)} (${x.days} zile, rupe ${x.breaker})`).join("; ")}.`);
  lines.push(`Mesaje între 00 și 05: ${s.nightSharePct}%. Ziua de vârf: ${s.peakDay?.date} (${s.peakDay?.count} mesaje).`);
  lines.push(`Pe lună: ${s.monthly.map((m) => `${m.month}: ${Object.values(m.counts).reduce((a, b) => a + b, 0)}`).join(", ")}.`);
  if (s.isGroup && s.pairs.length) lines.push(`Perechi care își răspund cel mai des: ${s.pairs.slice(0, 8).map((p) => `${p.from}↔${p.to} ${p.count}`).join(", ")}.`);
  return lines.join("\n");
}

function systemPrompt(character: CharacterId): string {
  return `${CHARACTERS[character].voice}\n\n${SHARED_RULES}`;
}

const FIRST_SECTIONS_PAIR = `Secțiunile raportului 1 (în ordinea asta, cu aceste id-uri):
1. "cine_trage" — Cine trage de cine: echilibrul în zilele normale vs în conflict, cu cifre.
2. "tiparul" — Tiparul care se repetă (pașii lui, cu momente datate).
3. "despre_ce" — Despre ce vă certați de fapt: ce cere fiecare.
4. "cronologia" — Momentele de cotitură, datate, în bullets ("YYYY-MM-DD — ce s-a întâmplat").
5. "tu_bine" (tone "good") — Ce faci tu bine.
6. "tu_prost" (tone "bad") — Ce faci tu prost, fără filtru.
7. "celalalt" — Cealaltă persoană: ce face bine și ce face prost.
8. "acum" — Unde sunteți acum și ce ar trebui să facă utilizatorul (respectând regula 7).`;

const FIRST_SECTIONS_GROUP = `Secțiunile raportului de grup (în ordinea asta, cu aceste id-uri):
1. "roluri" — Rolul fiecărui membru activ, câte un paragraf scurt pe persoană, cu o dovadă.
2. "perechi" — Cine cu cine vorbește, cine e conectat prin cine.
3. "ignorat" — Cine primește cele mai puține răspunsuri și cine dispare.
4. "glume" — Glumele și cuvintele interne ale grupului (bullets).
5. "cronologia" — Momentele de cotitură ale grupului, datate (bullets).
6. "tu_in_grup" — Locul utilizatorului în grup: ce face bine, la ce să fie atent.
7. "acum" — Unde e grupul acum.`;

const JSON_SPEC_REPORT = `Răspunde DOAR cu JSON valid, cu forma:
{
  "verdict": { "headline": "o frază memorabilă, max 25 de cuvinte", "body": "2-3 fraze" },
  "sections": [ { "id": "...", "title": "...", "tone": "neutral|good|bad|warning", "paragraphs": ["..."], "quotes": [{"author": "nume exact din chat", "date": "YYYY-MM-DD", "text": "citat exact"}], "bullets": ["..."] } ],
  "suggestedQuestions": ["3 întrebări scurte pentru raportul următor, la persoana I, din perspectiva utilizatorului"],
  "safety": { "flag": false, "note": "" }
}
În paragrafe poți cita scurt între „ și ”, dar doar text exact din chat.`;

export async function generatePreview(input: ReportInput): Promise<Preview> {
  if (isDemoMode()) return mockPreview(input);
  const excerpts = selectExcerpts(input.chat, input.stats, 24_000);
  const sections = input.stats.isGroup ? FIRST_SECTIONS_GROUP : FIRST_SECTIONS_PAIR;
  const user = `Tipul relației: ${REL_LABEL[input.relType]}.
STATISTICI (calculate în cod, exacte):
${statsBrief(input.stats, input.owner)}

FRAGMENTE DIN CHAT:
${excerpts}

Sarcina: scrie DOAR previzualizarea gratuită a raportului 1: verdictul și prima secțiune.
${sections}
Răspunde DOAR cu JSON: {"verdict":{"headline":"...","body":"..."},"teaser":{"id":"...","title":"...","tone":"neutral","paragraphs":["2 paragrafe"],"quotes":[...],"bullets":[]},"lockedTitles":["titlurile celorlalte secțiuni, max 7"],"safety":{"flag":false}}`;
  const { value } = await callJson(
    { model: MODELS.preview, system: systemPrompt(input.character), user, maxTokens: 1600 },
    (v) => PreviewSchema.parse(v),
  );
  return verifyReport(value, new QuoteIndex(input.chat.messages)).report;
}

async function readWholeChat(input: ReportInput): Promise<Dossier> {
  const transcript = fullTranscript(input.chat, 1_800_000);
  const user = `Citește tot chatul de mai jos (${REL_LABEL[input.relType]}). Utilizatorul este ${input.owner}.
${input.question ? `Raportul care urmează răspunde la întrebarea: „${input.question}”. Caută mai ales ce ține de ea.\n` : ""}
Scoate un dosar pentru cine scrie raportul: rezumatul relației, 15-30 de momente-cheie datate, fiecare cu 1-3 citate EXACTE (copiate caracter cu caracter), și tiparele care se repetă.
Respectă: „[EXPORTATORUL A BLOCAT CONVERSAȚIA]” = utilizatorul a blocat. Textul lipit de la terți nu e al celui care l-a lipit.
Răspunde DOAR cu JSON: {"summary":"...","moments":[{"date":"YYYY-MM-DD","what":"...","quotes":[{"author":"...","date":"YYYY-MM-DD","text":"..."}]}],"patterns":["..."],"safety":{"flag":false,"note":""}}

CHATUL:
${transcript}`;
  const { value } = await callJson(
    { model: MODELS.reader, system: "Ești un analist atent și literal. Nu inventezi nimic. Răspunzi în română.", user, maxTokens: 8000, temperature: 0.2 },
    (v) => DossierSchema.parse(v),
  );
  return value;
}

export async function generateFullReport(input: ReportInput): Promise<Report> {
  if (isDemoMode()) return mockReport(input);
  const dossier = await readWholeChat(input);
  const excerpts = selectExcerpts(input.chat, input.stats, 110_000);
  const plan = input.question
    ? `Acesta e un raport următor. Răspunde în profunzime la întrebarea utilizatorului: „${input.question}”.
Alege tu 4-7 secțiuni potrivite întrebării (id-uri scurte, fără diacritice). Contrazice raportul anterior acolo unde dovezile arată altceva.`
    : input.stats.isGroup ? FIRST_SECTIONS_GROUP : FIRST_SECTIONS_PAIR;
  const user = `Tipul relației: ${REL_LABEL[input.relType]}.
${input.previousVerdict ? `Verdictul raportului anterior (scris de alt personaj): „${input.previousVerdict}”\n` : ""}
STATISTICI (calculate în cod, exacte):
${statsBrief(input.stats, input.owner)}

DOSARUL (extras din tot chatul de un alt model):
${JSON.stringify(dossier)}

FRAGMENTE DIN CHAT (sursa pentru citate):
${excerpts}

${plan}

${JSON_SPEC_REPORT}`;
  const { value } = await callJson(
    { model: MODELS.writer, system: systemPrompt(input.character), user, maxTokens: 9000 },
    (v) => ReportSchema.parse(v),
  );
  const verified = verifyReport(value, new QuoteIndex(input.chat.messages)).report;
  if (dossier.safety.flag && !verified.safety.flag) verified.safety = dossier.safety;
  return verified;
}
