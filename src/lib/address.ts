/** Address validation / normalisation. Safe for client and server. */
import { getChain } from "./chains";

const EVM_RE = /^0x[a-fA-F0-9]{40}$/;
// Base58 alphabet (no 0, O, I, l). Solana public keys are 32 bytes → 32–44 chars.
const SOLANA_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function isEvmAddress(a: string): boolean {
  return EVM_RE.test(a);
}

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const B58_MAP = new Map([...B58].map((c, i) => [c, i]));

/** Decoded byte length of a base58 string, or null if it contains invalid characters. */
export function base58ByteLength(s: string): number | null {
  const bytes: number[] = [];
  for (const ch of s) {
    let carry = B58_MAP.get(ch);
    if (carry === undefined) return null;
    for (let i = 0; i < bytes.length; i++) {
      carry += bytes[i] * 58;
      bytes[i] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  let zeros = 0;
  while (zeros < s.length && s[zeros] === "1") zeros++;
  return bytes.length + zeros;
}

/** A Solana public key: base58 that decodes to exactly 32 bytes. */
export function isSolanaAddress(a: string): boolean {
  if (!SOLANA_RE.test(a)) return false;
  // Reject obviously non-key strings (e.g. all the same char)
  if (new Set(a).size <= 8) return false;
  return base58ByteLength(a) === 32;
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
