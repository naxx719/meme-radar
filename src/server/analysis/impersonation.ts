/**
 * Impersonation detection against a registry of well-known tokens and their canonical
 * contracts. Only exact symbol matches on the same chain are flagged as "high"; matches on
 * other chains could be legitimate bridged versions, so they are "medium".
 */
import type { Severity } from "./risk";

export interface KnownToken {
  symbol: string;
  name: string;
  contracts: Record<string, string>; // chainId → canonical address (normalised)
  nativeOnly?: boolean; // e.g. DOGE: no canonical token contract on these chains
}

export const KNOWN_TOKENS: KnownToken[] = [
  { symbol: "BONK", name: "Bonk", contracts: { solana: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263" } },
  { symbol: "WIF", name: "dogwifhat", contracts: { solana: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm" } },
  { symbol: "POPCAT", name: "Popcat", contracts: { solana: "7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr" } },
  { symbol: "TRUMP", name: "Official Trump", contracts: { solana: "6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN" } },
  { symbol: "PEPE", name: "Pepe", contracts: { ethereum: "0x6982508145454ce325ddbe47a25d4ec3d2311933" } },
  { symbol: "SHIB", name: "Shiba Inu", contracts: { ethereum: "0x95ad61b0a150d79219dcf64e1e6cc01f0b64c4ce" } },
  { symbol: "FLOKI", name: "Floki", contracts: { ethereum: "0xcf0c122c6b73ff809c693db761e7baebe62b6a2e" } },
  { symbol: "MOG", name: "Mog Coin", contracts: { ethereum: "0xaaee1a9723aadb7afa2810263653a34ba2c21c7a" } },
  { symbol: "BRETT", name: "Brett", contracts: { base: "0x532f27101965dd16442e59d40670faf5ebb142e4" } },
  { symbol: "DOGE", name: "Dogecoin", contracts: {}, nativeOnly: true },
  { symbol: "USDC", name: "USD Coin", contracts: { solana: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", ethereum: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48" } },
  { symbol: "USDT", name: "Tether", contracts: { solana: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", ethereum: "0xdac17f958d2ee523a2206206994597c13d831ec7" } },
];

export interface ImpersonationMatch {
  severity: Severity;
  title: string;
  detail: string;
  known: string;
}

function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

export function checkImpersonation(t: { chainId: string; address: string; symbol: string; name: string }): ImpersonationMatch[] {
  const sym = t.symbol.toUpperCase().replace(/^\$/, "").trim();
  const out: ImpersonationMatch[] = [];
  for (const k of KNOWN_TOKENS) {
    const canonicalHere = k.contracts[t.chainId];
    if (canonicalHere && canonicalHere === t.address) return []; // it *is* the canonical token
    if (sym === k.symbol) {
      if (k.nativeOnly) {
        out.push({ severity: "medium", known: k.symbol, title: `Uses the ticker of ${k.name}`, detail: `${k.name} (${k.symbol}) has no canonical token on this chain. This token reuses the ticker; it is not the original asset.` });
      } else if (canonicalHere) {
        out.push({ severity: "high", known: k.symbol, title: `Possible impersonation of ${k.name}`, detail: `The ticker ${k.symbol} matches ${k.name}, whose canonical contract on this chain is ${canonicalHere}. This token has a different address.` });
      } else {
        out.push({ severity: "medium", known: k.symbol, title: `Shares ticker with ${k.name}`, detail: `${k.name} (${k.symbol}) is established on ${Object.keys(k.contracts).join(", ")}. This could be a bridged version or an impersonation; verify the contract with the official project.` });
      }
    } else if (sym.length >= 4 && k.symbol.length >= 4 && !k.symbol.startsWith("USD") && levenshtein(sym, k.symbol) === 1) {
      out.push({ severity: "low", known: k.symbol, title: `Ticker similar to ${k.symbol}`, detail: `The ticker ${sym} differs by one character from ${k.name} (${k.symbol}).` });
    } else if (/^(USD[CT]?|TETHER)$/i.test(sym) === false && new RegExp(`\\b${k.name}\\b`, "i").test(t.name) && /official|real|v2|2\.0|classic|new/i.test(t.name)) {
      out.push({ severity: "medium", known: k.symbol, title: `Name references ${k.name}`, detail: `The name "${t.name}" references ${k.name} with wording often used by copycat tokens.` });
    }
  }
  return out;
}
