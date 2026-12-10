// Mod demo: fără cheie de API, raportul e construit doar din statistici și citate reale.
// Folosit în dezvoltare și în teste. Textul e marcat clar ca demo.
import type { ReportInput } from "./report";
import type { Preview, Quote, Report } from "./schema";

const day = (ts: number) => new Date(ts).toISOString().slice(0, 10);

function pickQuotes(input: ReportInput, author: string, n: number): Quote[] {
  return input.chat.messages
    .filter((m) => m.author === author && m.kind === "text" && m.text.length > 25 && m.text.length < 220)
    .sort((a, b) => b.text.length - a.text.length)
    .slice(0, n)
    .map((m) => ({ author, date: day(m.ts), text: m.text.split("\n")[0] }));
}

function people(input: ReportInput) {
  const me = input.stats.perPerson.find((p) => p.name === input.owner) ?? input.stats.perPerson[0];
  const other = input.stats.perPerson.find((p) => p.name !== me.name) ?? me;
  return { me, other };
}

export function mockPreview(input: ReportInput): Preview {
  const { me, other } = people(input);
  const s = input.stats;
  const starter = me.initiations >= other.initiations ? "tu" : other.name;
  return {
    verdict: {
      headline: input.stats.isGroup
        ? `[DEMO] Grupul ăsta are ${s.participants.length} oameni, dar ${s.perPerson[0].name} ține singur o cincime din conversație.`
        : `[DEMO] În ${s.days} zile v-ați scris ${s.totalMessages.toLocaleString("ro-RO")} de mesaje, iar ${starter === "tu" ? "tu ești cel care începe" : `${other.name} e cea care începe`} mai des.`,
      body: "Acesta e un raport demo, generat fără AI, doar din cifre. Cu cheia de API setată, aici scrie Telefonul.",
    },
    teaser: {
      id: "cine_trage",
      title: "Cine trage de cine",
      tone: "neutral",
      paragraphs: [
        `Tu ai trimis ${me.messages} de mesaje, ${other.name} ${other.messages}. Tu ai început ${me.initiations} conversații, ${other.name} ${other.initiations}.`,
        `Timpul median de răspuns: tu ${me.medianReplyMin} min, ${other.name} ${other.medianReplyMin} min.`,
      ],
      quotes: pickQuotes(input, other.name, 1),
      bullets: [],
    },
    lockedTitles: ["Tiparul care se repetă", "Despre ce vă certați de fapt", "Cronologia", "Ce faci tu bine", "Ce faci tu prost", "Unde sunteți acum"],
    safety: { flag: false },
  };
}

export function mockReport(input: ReportInput): Report {
  const { me, other } = people(input);
  const s = input.stats;
  const p = mockPreview(input);
  return {
    verdict: p.verdict,
    sections: [
      p.teaser,
      {
        id: "tiparul",
        title: input.question ? `Răspuns la: ${input.question}` : "Tiparul care se repetă",
        tone: "neutral",
        paragraphs: [
          s.blocks.length
            ? `Ai blocat conversația ${s.blocks.length === 1 ? "o dată" : `de ${s.blocks.length} ori`}. Cea mai scurtă blocare a durat ${Math.min(...s.blocks.map((b) => b.minutes ?? 99999))} minute.`
            : "Nicio blocare în perioada exportată.",
          `${s.nightSharePct}% din mesaje sunt trimise între 00 și 05.`,
        ],
        quotes: pickQuotes(input, me.name, 2),
        bullets: [],
      },
      {
        id: "cronologia",
        title: "Cronologia",
        tone: "neutral",
        paragraphs: [],
        quotes: [],
        bullets: [
          `${day(s.firstTs)} — începutul exportului`,
          ...(s.peakDay ? [`${s.peakDay.date} — ziua cu cele mai multe mesaje (${s.peakDay.count})`] : []),
          ...s.blocks.slice(0, 4).map((b) => `${day(b.blockedAt)} — blocare`),
          `${day(s.lastTs)} — ultimul mesaj`,
        ],
      },
      { id: "tu_bine", title: "Ce faci tu bine", tone: "good", paragraphs: [`Răspunzi în ${me.medianReplyMin} minute, median.`], quotes: [], bullets: [] },
      { id: "tu_prost", title: "Ce faci tu prost", tone: "bad", paragraphs: [`Ai ${me.keywords.ok_scurt} răspunsuri de tip „ok” sau „.”.`], quotes: [], bullets: [] },
      { id: "celalalt", title: other.name, tone: "neutral", paragraphs: [`${other.name} a scris „te rog” de ${other.keywords.te_rog} ori.`], quotes: pickQuotes(input, other.name, 2), bullets: [] },
      { id: "acum", title: "Unde sunteți acum", tone: "neutral", paragraphs: ["[DEMO] Aici apare concluzia scrisă de personaj."], quotes: [], bullets: [] },
    ],
    suggestedQuestions: ["Cine a avut dreptate în certuri?", "Ce ne-a ținut împreună?", "Ce schimb concret la mine?"],
    safety: { flag: false },
  };
}
