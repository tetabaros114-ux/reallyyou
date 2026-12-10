import { test } from "node:test";
import assert from "node:assert/strict";
import { parseWhatsApp } from "../src/lib/whatsapp/parse";
import { computeStats } from "../src/lib/whatsapp/stats";
import { selectExcerpts } from "../src/lib/whatsapp/select";
import { QuoteIndex, verifyReport } from "../src/lib/ai/verify";

// Chaturi sintetice (inventate), nu date reale.
const IOS = `[01.03.2026, 21:00:00] Ana: ‎Messages and calls are end-to-end encrypted. Only people in this chat can read, listen to, or share them.
[01.03.2026, 21:00:05] Ana: salut, ce faci?
[01.03.2026, 21:00:20] Bogdan: bine, tu?
pe mai multe rânduri
[01.03.2026, 21:01:00] Ana: ‎image omitted
[01.03.2026, 21:02:00] Bogdan: te iubesc
[02.03.2026, 09:00:00] Ana: ok
[02.03.2026, 09:05:00] Ana: ‎You blocked this person.
[02.03.2026, 09:20:00] Ana: ‎You unblocked this person.
[02.03.2026, 09:21:00] Bogdan: ‎Missed voice call
[02.03.2026, 09:22:00] Bogdan: ‎Voice call, ‎12 min
[02.03.2026, 09:23:00] Bogdan: mama a adăugat sare
[02.03.2026, 09:24:00] Ana: This message was deleted.
`;

const ANDROID_US = `3/14/26, 9:05 PM - Messages and calls are end-to-end encrypted.
3/14/26, 9:05 PM - Ana: hey
3/14/26, 9:06 PM - Bogdan: <Media omitted>
3/15/26, 12:01 AM - Ana: late
3/15/26, 12:30 PM - Bogdan: noon
`;

test("iOS: autori, mesaje multi-linie, media, blocări, apeluri", () => {
  const c = parseWhatsApp(IOS.repeat(1));
  assert.equal(c.format, "ios");
  assert.deepEqual([...c.participants].sort(), ["Ana", "Bogdan"]);
  const multi = c.messages.find((m) => m.text.startsWith("bine, tu?"));
  assert.ok(multi?.text.includes("pe mai multe rânduri"));
  assert.equal(c.messages.find((m) => m.text.includes("image omitted"))?.kind, "media");
  assert.equal(c.messages.filter((m) => m.kind === "block").length, 1);
  assert.equal(c.messages.find((m) => m.text.includes("Missed voice call"))?.kind, "missed_call");
  assert.equal(c.messages.find((m) => m.text.includes("12 min"))?.callMinutes, 12);
  assert.equal(c.messages.find((m) => m.text === "mama a adăugat sare")?.kind, "text");
  assert.equal(c.messages.find((m) => m.text.startsWith("This message was deleted"))?.kind, "deleted");
  assert.equal(new Date(c.messages[1].ts).toISOString(), "2026-03-01T21:00:05.000Z");
});

test("Android cu AM/PM și ordine lună/zi", () => {
  const c = parseWhatsApp(ANDROID_US);
  assert.equal(c.format, "android");
  assert.equal(new Date(c.messages.find((m) => m.text === "late")!.ts).toISOString(), "2026-03-15T00:01:00.000Z");
  assert.equal(new Date(c.messages.find((m) => m.text === "noon")!.ts).toISOString(), "2026-03-15T12:30:00.000Z");
  assert.equal(c.messages[0].kind, "system");
});

test("statistici: blocarea e atribuită exportatorului și are durată", () => {
  const c = parseWhatsApp(IOS);
  const s = computeStats(c, "Ana");
  assert.equal(s.blocks.length, 1);
  assert.equal(s.blocks[0].minutes, 15);
  const bogdan = s.perPerson.find((p) => p.name === "Bogdan")!;
  assert.equal(bogdan.keywords.te_iubesc, 1);
  assert.equal(bogdan.callsStarted, 2);
  assert.equal(bogdan.callsMissed, 1);
  assert.ok(selectExcerpts(c, s, 5000).includes("EXPORTATORUL A BLOCAT"));
});

test("verificarea citatelor scoate citatele inventate", () => {
  const c = parseWhatsApp(IOS);
  const idx = new QuoteIndex(c.messages);
  const out = verifyReport(
    {
      sections: [
        {
          id: "x", title: "t", tone: "neutral" as const, bullets: [],
          paragraphs: ["El a scris „te iubesc” atunci. Ea a scris „nu te mai suport” apoi."],
          quotes: [
            { author: "Bogdan", date: "2026-03-01", text: "te iubesc" },
            { author: "Ana", date: "2026-03-02", text: "citat inventat complet" },
          ],
        },
      ],
    },
    idx,
  );
  assert.equal(out.report.sections![0].quotes.length, 1);
  assert.equal(out.report.sections![0].paragraphs[0], "El a scris „te iubesc” atunci.");
  assert.equal(out.dropped, 2);
});
