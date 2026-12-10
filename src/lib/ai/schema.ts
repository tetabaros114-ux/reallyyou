import { z } from "zod";

export const QuoteSchema = z.object({
  author: z.string(),
  date: z.string().describe("YYYY-MM-DD"),
  text: z.string(),
});

export const SectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  paragraphs: z.array(z.string()).default([]),
  quotes: z.array(QuoteSchema).default([]),
  bullets: z.array(z.string()).default([]),
  /** "good" | "bad" pentru secțiunile de tip „ce faci bine / prost” */
  tone: z.enum(["neutral", "good", "bad", "warning"]).default("neutral"),
});

export const ReportSchema = z.object({
  verdict: z.object({ headline: z.string(), body: z.string() }),
  sections: z.array(SectionSchema),
  suggestedQuestions: z.array(z.string()).max(3).default([]),
  safety: z.object({ flag: z.boolean(), note: z.string().optional() }).default({ flag: false }),
});

export const PreviewSchema = z.object({
  verdict: z.object({ headline: z.string(), body: z.string() }),
  teaser: SectionSchema,
  lockedTitles: z.array(z.string()).max(8),
  safety: z.object({ flag: z.boolean(), note: z.string().optional() }).default({ flag: false }),
});

/** Dosarul scos de modelul cu context lung din tot chatul (pasul 1). */
export const DossierSchema = z.object({
  summary: z.string(),
  moments: z
    .array(
      z.object({
        date: z.string(),
        what: z.string(),
        quotes: z.array(QuoteSchema).default([]),
      }),
    )
    .default([]),
  patterns: z.array(z.string()).default([]),
  safety: z.object({ flag: z.boolean(), note: z.string().optional() }).default({ flag: false }),
});

export type Quote = z.infer<typeof QuoteSchema>;
export type Section = z.infer<typeof SectionSchema>;
export type Report = z.infer<typeof ReportSchema>;
export type Preview = z.infer<typeof PreviewSchema>;
export type Dossier = z.infer<typeof DossierSchema>;
