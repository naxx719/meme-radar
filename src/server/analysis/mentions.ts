/**
 * Token mention extraction from free text (posts, comments, headlines).
 *
 * - Contract addresses are high-confidence identifiers.
 * - $CASHTAGS are ambiguous: many tokens share a symbol, so a cashtag match is
 *   weighted by how many tracked tokens use that symbol.
 */
import { isEvmAddress, isSolanaAddress } from "@/lib/address";

/** Majors, stablecoins and common false positives that are not memecoin signals. */
export const IGNORED_SYMBOLS = new Set([
  "USD", "USDT", "USDC", "DAI", "EUR", "GBP", "BTC", "ETH", "SOL", "BNB", "XRP", "ADA",
  "WETH", "WBTC", "WSOL", "STETH", "AVAX", "MATIC", "POL", "DOT", "LINK", "TRX", "TON",
  "SPX", "SPY", "QQQ", "TSLA", "NVDA", "AAPL", "AMZN", "MSFT", "GOOG", "META", "CAD", "AUD",
]);

const CASHTAG_RE = /(?:^|[^\w$])\$([A-Za-z][A-Za-z0-9]{1,11})(?![\w])/g;
const EVM_RE = /\b0x[a-fA-F0-9]{40}\b/g;
// Boundaries use the full alphanumeric class so fragments of longer strings (e.g. an EVM
// address split at a "0", which is not base58) are not mistaken for Solana addresses.
const SOLANA_RE = /(?<![A-Za-z0-9])[1-9A-HJ-NP-Za-km-z]{32,44}(?![A-Za-z0-9])/g;

export interface ExtractedMentions {
  cashtags: string[]; // upper-case, unique
  evmAddresses: string[]; // lower-case, unique
  solanaAddresses: string[]; // unique, case preserved
}

export function extractCashtags(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(CASHTAG_RE)) {
    const sym = m[1].toUpperCase();
    if (/^\d/.test(sym)) continue;
    if (IGNORED_SYMBOLS.has(sym)) continue;
    // "$5K", "$10M" style money amounts are excluded by the leading-letter rule; also drop K/M/B suffix money
    if (/^[KMB]\d*$/.test(sym)) continue;
    out.add(sym);
  }
  return [...out];
}

export function extractAddresses(text: string): { evm: string[]; solana: string[] } {
  const evm = new Set<string>();
  for (const m of text.matchAll(EVM_RE)) if (isEvmAddress(m[0])) evm.add(m[0].toLowerCase());
  const solana = new Set<string>();
  for (const m of text.matchAll(SOLANA_RE)) {
    const a = m[0];
    // Require a mix of digits and letters to avoid long base58-looking words/hashes in URLs
    if (!/\d/.test(a) || !/[A-Za-z]/.test(a)) continue;
    if (isSolanaAddress(a)) solana.add(a);
  }
  return { evm: [...evm], solana: [...solana] };
}

export function extractMentions(text: string): ExtractedMentions {
  const { evm, solana } = extractAddresses(text);
  return { cashtags: extractCashtags(text), evmAddresses: evm, solanaAddresses: solana };
}

export interface TokenRef {
  id: string;
  symbol: string;
  address: string;
  chainId: string;
}

export interface ResolvedMention {
  tokenId: string | null;
  symbol: string;
  matchType: "ADDRESS" | "CASHTAG" | "UNRESOLVED";
  confidence: number;
}

/**
 * Resolve extracted identifiers to tracked tokens.
 * @param byAddress map of normalised address → token
 * @param bySymbol map of UPPER symbol → tokens sharing that symbol
 */
export function resolveMentions(
  ex: ExtractedMentions,
  byAddress: Map<string, TokenRef>,
  bySymbol: Map<string, TokenRef[]>,
): ResolvedMention[] {
  const out: ResolvedMention[] = [];
  const seenTokens = new Set<string>();
  for (const a of [...ex.evmAddresses, ...ex.solanaAddresses]) {
    const t = byAddress.get(a);
    if (t && !seenTokens.has(t.id)) {
      seenTokens.add(t.id);
      out.push({ tokenId: t.id, symbol: t.symbol.toUpperCase(), matchType: "ADDRESS", confidence: 1 });
    }
  }
  for (const sym of ex.cashtags) {
    const candidates = bySymbol.get(sym) ?? [];
    // If the post also named a contract for this symbol, the cashtag adds nothing new.
    if (candidates.some((c) => seenTokens.has(c.id))) continue;
    if (!candidates.length) {
      out.push({ tokenId: null, symbol: sym, matchType: "UNRESOLVED", confidence: 0 });
      continue;
    }
    // Ambiguous symbols split confidence; we attribute to the first (caller sorts by liquidity).
    const top = candidates[0];
    seenTokens.add(top.id);
    out.push({ tokenId: top.id, symbol: sym, matchType: "CASHTAG", confidence: Math.round((1 / candidates.length) * 100) / 100 });
  }
  return out;
}
