/**
 * News classification, de-duplication and "potentially misleading" heuristics.
 * Rule-based so it works without an LLM; the AI job may refine category and summary.
 */
import { createHash } from "node:crypto";

export type NewsCategory =
  | "NEW_LAUNCH" | "EXCHANGE_LISTING" | "TOKEN_MIGRATION" | "PARTNERSHIP"
  | "COMMUNITY" | "SECURITY_INCIDENT" | "REGULATORY" | "MARKET_TRENDS";

const RULES: [NewsCategory, RegExp][] = [
  ["SECURITY_INCIDENT", /\b(hack(ed|er|s)?|exploit(ed)?|drain(ed|er)?|rug ?pull(ed)?|rugged|scam(mer|s)?|phishing|stolen|vulnerabilit(y|ies)|attack(er|ed)?|breach|honeypot|compromised)\b/i],
  ["REGULATORY", /\b(sec|cftc|regulat\w*|lawsuit|sued|court|judge|ban(s|ned)?|legislat\w*|bill|senate|congress|doj|fca|mica|esma|compliance|enforcement|sanction\w*|tax(es|ation)?)\b/i],
  ["EXCHANGE_LISTING", /\b(list(s|ed|ing)?|delist(s|ed|ing)?|adds? support|now (available|trading)|perpetuals? (launch|listing)|spot trading)\b.*\b(binance|coinbase|kraken|okx|bybit|upbit|bithumb|kucoin|gate\.?io|robinhood|bitget|mexc|exchange)\b|\b(binance|coinbase|kraken|okx|bybit|upbit|robinhood|kucoin|bitget|mexc)\b.*\b(list(s|ed|ing)?|delist\w*|adds?)\b/i],
  ["TOKEN_MIGRATION", /\b(migrat\w*|token swap|rebrand\w*|redenominat\w*|v2 token|bridg(e|ed|ing) to|moves? to (solana|base|ethereum|bnb)|graduat(e|ed|es) (from|to)|raydium migration|pump\.?fun graduat\w*)\b/i],
  ["PARTNERSHIP", /\b(partner(s|ed|ship)?|collaborat\w*|teams? up|integrat(es|ed|ion)|joins forces|alliance|backs?|invest(s|ed|ment) in)\b/i],
  ["NEW_LAUNCH", /\b(launch(es|ed|ing)?|debut\w*|unveil\w*|goes live|went live|fair launch|presale|stealth launch|new (meme)?coin|introduc(es|ed|ing)|airdrop(s|ped)? (launch|new))\b/i],
  ["COMMUNITY", /\b(community|dao|governance|vote|proposal|burn(s|ed)?|buyback|airdrop|holders?|meetup|takeover|cto)\b/i],
];

export function categorizeNews(title: string, summary = ""): NewsCategory {
  const t = `${title}`;
  for (const [cat, re] of RULES) if (re.test(t)) return cat;
  const s = summary.slice(0, 400);
  for (const [cat, re] of RULES) if (re.test(s)) return cat;
  return "MARKET_TRENDS";
}

const STOP = new Set(["the", "a", "an", "of", "to", "in", "on", "for", "and", "or", "as", "is", "are", "with", "by", "at", "from", "after", "its", "it", "this", "that", "be", "has", "have", "will", "says", "said"]);

export function titleTokens(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .replace(/[^a-z0-9$\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 1 && !STOP.has(w)),
  );
}

export function titleHash(title: string): string {
  return createHash("sha1").update([...titleTokens(title)].sort().join(" ")).digest("hex");
}

/** Similarity of two headlines (Jaccard on content words). */
export function titleSimilarity(a: string, b: string): number {
  const A = titleTokens(a);
  const B = titleTokens(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter);
}

export const DUPLICATE_SIMILARITY = 0.6;

export function findDuplicateStory(title: string, recent: { id: string; title: string }[]): string | null {
  const h = titleHash(title);
  for (const r of recent) {
    if (titleHash(r.title) === h) return r.id;
    if (titleSimilarity(title, r.title) >= DUPLICATE_SIMILARITY) return r.id;
  }
  return null;
}

const TIER1 = /coindesk|the block|theblock|reuters|bloomberg|decrypt|blockworks|cointelegraph|dl news|the defiant|financial times|wsj|cnbc/i;
const PR_SOURCES = /globenewswire|prnewswire|business wire|accesswire|newsbtc press|press release|sponsored|chainwire|btcwire/i;

export function sourceCredibility(source: string, sourceType: string): number {
  if (TIER1.test(source)) return 0.85;
  if (PR_SOURCES.test(source)) return 0.25;
  if (sourceType === "official") return 0.8;
  if (sourceType === "reddit" || sourceType === "x") return 0.35;
  return 0.55;
}

export function misleadingFlags(title: string, summary: string, source: string): string[] {
  const flags: string[] = [];
  const text = `${title} ${summary}`;
  if (/\b(\d{2,5}x|\d{3,}%)\b.*\b(soon|next|potential|could|will)\b|\b(next|potential) (100|1000)x\b/i.test(text)) flags.push("Promises outsized returns (e.g. '100x')");
  if (/\bguarantee(d|s)?\b|\brisk[- ]free\b|\bcan'?t lose\b/i.test(text)) flags.push("Claims guaranteed or risk-free gains");
  if (/\bprice prediction\b|\bwill (hit|reach|explode|skyrocket|moon)\b/i.test(title)) flags.push("Speculative price prediction");
  if (/\b(sponsored|press release|paid (post|content)|advertorial|partner content)\b/i.test(text) || PR_SOURCES.test(source)) flags.push("Sponsored or press-release content");
  if (/\b(rumou?r(ed|s)?|unconfirmed|reportedly|allegedly|leak(ed)?|sources say)\b/i.test(title)) flags.push("Unconfirmed / rumour-based report");
  if (/\b(presale|pre-sale|ico)\b.*\b(buy|join|last chance|ending|bonus)\b/i.test(text)) flags.push("Presale promotion");
  const letters = title.replace(/[^A-Za-z]/g, "");
  if (letters.length > 20 && letters.replace(/[^A-Z]/g, "").length / letters.length > 0.6) flags.push("Sensational all-caps headline");
  return flags;
}
