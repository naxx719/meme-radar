/**
 * Duplicate and spam heuristics for social posts. The goal is to stop coordinated
 * shilling, copy-paste campaigns and bot floods from being counted as genuine interest.
 */
import { createHash } from "node:crypto";

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/0x[a-f0-9]{40}/g, " ")
    .replace(/[1-9a-hj-np-z]{32,44}/gi, " ")
    .replace(/[@#$]\w+/g, (m) => (m.startsWith("$") ? m : " ")) // keep cashtags, drop handles/hashtags
    .replace(/[^\p{L}\p{N}$\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function contentHash(text: string): string {
  return createHash("sha1").update(normalizeText(text)).digest("hex");
}

export function shingles(text: string, n = 3): Set<string> {
  const words = normalizeText(text).split(" ").filter(Boolean);
  const out = new Set<string>();
  if (words.length < n) {
    if (words.length) out.add(words.join(" "));
    return out;
  }
  for (let i = 0; i <= words.length - n; i++) out.add(words.slice(i, i + n).join(" "));
  return out;
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size && !b.size) return 1;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

/** Near-duplicate threshold on 3-word shingles. */
export const NEAR_DUP_THRESHOLD = 0.7;

export function findNearDuplicate(
  text: string,
  recent: { id: string; text: string }[],
  threshold = NEAR_DUP_THRESHOLD,
): string | null {
  const s = shingles(text);
  if (s.size < 3) return null; // too short to judge similarity reliably
  for (const r of recent) if (jaccard(s, shingles(r.text)) >= threshold) return r.id;
  return null;
}

const SPAM_PHRASES = [
  /\b(1000|100|50)x\b.*\b(guarantee|easy|sure)/i,
  /\bguaranteed\b/i,
  /\bfree\s+(airdrop|tokens?|money)\b/i,
  /\bclaim\s+(your|now|here)\b/i,
  /\bgiveaway\b/i,
  /\bdm\s+(me|for)\b/i,
  /\bsend\s+\d+\s*(sol|eth|bnb)\b/i,
  /\bpump\s+group\b/i,
  /\bjoin\s+(my|our)\s+(vip|signal)/i,
  /\bpromo(tion)?\s+service\b/i,
  /\bwallet\s+(drainer|connect)\b/i,
];

export interface SpamInput {
  text: string;
  cashtagCount: number;
  authorFollowers?: number | null;
  authorCreatedAt?: Date | null;
  authorPostsLastHour?: number; // posts by same author in last hour that mention tokens
  isDuplicate: boolean;
  now?: Date;
}

export interface SpamResult {
  score: number; // 0..1
  reasons: string[];
}

/** Score ≥ SPAM_THRESHOLD is excluded from genuine counts. */
export const SPAM_THRESHOLD = 0.6;

export function spamScore(i: SpamInput): SpamResult {
  const reasons: string[] = [];
  let score = 0;
  if (i.isDuplicate) {
    score += 0.6;
    reasons.push("duplicate or near-duplicate of an earlier post");
  }
  if (i.cashtagCount >= 6) {
    score += 0.35;
    reasons.push(`mentions ${i.cashtagCount} different tickers`);
  } else if (i.cashtagCount >= 4) {
    score += 0.15;
    reasons.push(`mentions ${i.cashtagCount} tickers`);
  }
  const phraseHits = SPAM_PHRASES.filter((re) => re.test(i.text)).length;
  if (phraseHits) {
    score += Math.min(0.5, 0.25 * phraseHits);
    reasons.push("promotional / scam phrasing");
  }
  const now = (i.now ?? new Date()).getTime();
  if (i.authorCreatedAt) {
    const ageDays = (now - i.authorCreatedAt.getTime()) / 86400000;
    if (ageDays < 7) {
      score += 0.3;
      reasons.push("account younger than 7 days");
    } else if (ageDays < 30) {
      score += 0.1;
      reasons.push("account younger than 30 days");
    }
  }
  if (typeof i.authorFollowers === "number" && i.authorFollowers < 10) {
    score += 0.1;
    reasons.push("author has fewer than 10 followers");
  }
  if ((i.authorPostsLastHour ?? 0) >= 5) {
    score += 0.3;
    reasons.push(`author posted ${i.authorPostsLastHour} token posts in the last hour`);
  }
  const letters = i.text.replace(/[^A-Za-z]/g, "");
  if (letters.length > 30 && letters.replace(/[^A-Z]/g, "").length / letters.length > 0.7) {
    score += 0.1;
    reasons.push("mostly upper-case");
  }
  const emoji = (i.text.match(/\p{Extended_Pictographic}/gu) ?? []).length;
  if (emoji >= 10) {
    score += 0.1;
    reasons.push("emoji flood");
  }
  return { score: Math.min(1, Math.round(score * 100) / 100), reasons };
}
