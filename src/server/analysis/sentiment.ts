/**
 * Lightweight crypto-specific lexicon sentiment. It is an automated estimate:
 * sarcasm and irony are common in memecoin communities and are not detected.
 * When an LLM is configured the social job can refine labels (sentimentMethod = "ai").
 */
const POSITIVE: Record<string, number> = {
  bullish: 2, moon: 1.5, mooning: 2, gem: 1.5, pump: 0.5, pumping: 1, send: 0.5, sending: 1,
  buy: 0.5, buying: 1, bought: 0.5, accumulate: 1, hodl: 1, hold: 0.3, strong: 1, great: 1,
  love: 1, amazing: 1.5, huge: 1, ath: 1.5, breakout: 1.5, undervalued: 1.5, based: 1, lfg: 1.5,
  rocket: 1, legit: 1, community: 0.5, listing: 1, listed: 1, partnership: 1, wagmi: 1.5, early: 0.7,
  gains: 1, profit: 1, win: 1, winning: 1, safu: 1, locked: 0.5, renounced: 0.5,
};
const NEGATIVE: Record<string, number> = {
  bearish: 2, dump: 1.5, dumping: 2, dumped: 1.5, rug: 3, rugged: 3, rugpull: 3, scam: 3, scammer: 3,
  honeypot: 3, sell: 0.5, selling: 1, sold: 0.5, dead: 2, rekt: 2, crash: 2, crashing: 2, fud: 1,
  fake: 2, exploit: 2.5, hacked: 2.5, hack: 2, drained: 2.5, avoid: 2, warning: 1.5, careful: 1,
  ponzi: 2.5, bot: 0.5, bots: 1, insider: 1.5, insiders: 1.5, jeet: 1, jeets: 1, ngmi: 1.5, loss: 1,
  losses: 1, bleeding: 1.5, down: 0.5, worthless: 2, sus: 1.5, suspicious: 1.5, stolen: 2.5, phishing: 2.5,
};
const NEGATORS = new Set(["not", "no", "never", "isnt", "isn't", "dont", "don't", "aint", "without", "zero"]);
const POS_EMOJI = /🚀|💎|🔥|📈|🌕|💰|✅|🟢/gu;
const NEG_EMOJI = /📉|💀|⚠️|🚨|🔴|❌|🤡/gu;

export interface SentimentResult {
  score: number; // -1 … 1
  label: "positive" | "neutral" | "negative";
}

export function lexiconSentiment(text: string): SentimentResult {
  const words = text.toLowerCase().replace(/[^a-z0-9'\s]/g, " ").split(/\s+/).filter(Boolean);
  let raw = 0;
  let hits = 0;
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const p = POSITIVE[w] ?? 0;
    const n = NEGATIVE[w] ?? 0;
    if (!p && !n) continue;
    const negated = NEGATORS.has(words[i - 1] ?? "") || NEGATORS.has(words[i - 2] ?? "");
    let v = p - n;
    if (negated) v = -v * 0.7;
    raw += v;
    hits++;
  }
  raw += (text.match(POS_EMOJI) ?? []).length * 0.5;
  raw -= (text.match(NEG_EMOJI) ?? []).length * 0.7;
  if (!hits && raw === 0) return { score: 0, label: "neutral" };
  const score = Math.max(-1, Math.min(1, raw / 4));
  const label = score > 0.15 ? "positive" : score < -0.15 ? "negative" : "neutral";
  return { score: Math.round(score * 100) / 100, label };
}
