/** Address validation / normalisation. Safe for client and server. */
import { getChain } from "./chains";

const EVM_RE = /^0x[a-fA-F0-9]{40}$/;
// Base58 alphabet (no 0, O, I, l). Solana public keys are 32 bytes → 32–44 chars.
const SOLANA_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function isEvmAddress(a: string): boolean {
  return EVM_RE.test(a);
}

export function isSolanaAddress(a: string): boolean {
  if (!SOLANA_RE.test(a)) return false;
  // Reject obviously non-key strings (e.g. all the same char)
  return new Set(a).size > 8;
}

/** Validate an address for a chain and return its canonical form, or null if invalid. */
export function normalizeAddress(chainId: string, address: string): string | null {
  const chain = getChain(chainId);
  if (!chain) return null;
  const a = address.trim();
  if (chain.isEvm) return isEvmAddress(a) ? a.toLowerCase() : null;
  return isSolanaAddress(a) ? a : null;
}

/** Guess which chain family an address belongs to. */
export function addressFamily(a: string): "evm" | "solana" | null {
  if (isEvmAddress(a)) return "evm";
  if (isSolanaAddress(a)) return "solana";
  return null;
}

export function shortAddress(a: string, chars = 4): string {
  if (a.length <= chars * 2 + 3) return a;
  return `${a.slice(0, chars + (a.startsWith("0x") ? 2 : 0))}…${a.slice(-chars)}`;
}
