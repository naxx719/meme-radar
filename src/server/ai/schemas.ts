import { z } from "zod";

/** Every statement is tagged so the UI can separate verified facts from estimates and AI interpretation. */
export const StatementSchema = z.object({
  text: z.string(),
  kind: z.enum(["FACT", "ESTIMATE", "INTERPRETATION"]),
  refs: z.array(z.string()), // keys into the facts object, e.g. "market", "risk.factors", "posts[2]"
});
export type Statement = z.infer<typeof StatementSchema>;

export const TokenAnalysisSchema = z.object({
  headline: z.string(),
  whatItIs: z.array(StatementSchema),
  whyDiscussed: z.array(StatementSchema),
  marketActivity: z.array(StatementSchema),
  socialMomentum: z.array(StatementSchema),
  warningSigns: z.array(StatementSchema),
  recentNews: z.array(StatementSchema),
  dataLimitations: z.array(StatementSchema),
  recentChanges: z.array(StatementSchema),
});
export type TokenAnalysis = z.infer<typeof TokenAnalysisSchema>;

export const SECTION_TITLES: Record<Exclude<keyof TokenAnalysis, "headline">, string> = {
  whatItIs: "What the token is",
  whyDiscussed: "Why people are discussing it",
  marketActivity: "Current market activity",
  socialMomentum: "Social momentum",
  warningSigns: "Potential warning signs",
  recentNews: "Important recent news",
  dataLimitations: "Data limitations",
  recentChanges: "What has changed recently",
};

export const NewsSummariesSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      summary: z.string(),
      category: z.enum(["NEW_LAUNCH", "EXCHANGE_LISTING", "TOKEN_MIGRATION", "PARTNERSHIP", "COMMUNITY", "SECURITY_INCIDENT", "REGULATORY", "MARKET_TRENDS"]),
    }),
  ),
});

export const SentimentBatchSchema = z.object({
  items: z.array(z.object({ id: z.string(), label: z.enum(["positive", "neutral", "negative"]), score: z.number() })),
});
