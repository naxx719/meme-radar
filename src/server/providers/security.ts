import "server-only";
import { fetchJson } from "../http";
import { env } from "@/lib/env";
import { getChain } from "@/lib/chains";
import { num, chunk } from "@/lib/utils";
import type { SecuritySignals } from "../analysis/risk";

/**
 * Security providers. Each returns raw JSON (stored for transparency in SecurityReport)
 * plus a pure normaliser into SecuritySignals.
 *  - GoPlus Security: https://docs.gopluslabs.io (EVM + Solana)
 *  - RugCheck: https://api.rugcheck.xyz/swagger (Solana)
 *  - Honeypot.is: https://docs.honeypot.is (Ethereum, BSC, Base)
 */

const flag = (v: unknown): boolean | undefined => (v === "1" || v === 1 ? true : v === "0" || v === 0 ? false : undefined);
const pct01 = (v: unknown): number | undefined => {
  const n = num(v);
  return n === undefined ? undefined : n * 100;
};

// ── GoPlus (EVM) ─────────────────────────────────────────────────────────
type GpHolder = { address?: string; tag?: string; is_contract?: number; percent?: string; is_locked?: number };
export type GoPlusEvmResult = Record<string, unknown> & { holders?: GpHolder[]; lp_holders?: GpHolder[] };

const DEAD = /^0x0{40}$|^0x0{36}dead$|^0x000000000000000000000000000000000000dead$/i;

export function normalizeGoPlusEvm(r: GoPlusEvmResult, fetchedAt: string): SecuritySignals {
  const lpAddrs = new Set((r.lp_holders ?? []).map((h) => h.address?.toLowerCase()));
  // Exclude burn addresses, locked holders and LP pair contracts from concentration
  const holders = (r.holders ?? []).filter((h) => !DEAD.test(h.address ?? "") && !h.is_locked && !(r.dex as unknown[] | undefined)?.some((d) => (d as { pair?: string }).pair?.toLowerCase() === h.address?.toLowerCase()) && !lpAddrs.has(h.address?.toLowerCase()));
  const holderPcts = holders.map((h) => (num(h.percent) ?? 0) * 100);
  const lpTotal = (r.lp_holders ?? []).reduce((s, h) => s + (num(h.percent) ?? 0), 0);
  const lpLocked = (r.lp_holders ?? []).filter((h) => h.is_locked === 1 || DEAD.test(h.address ?? "")).reduce((s, h) => s + (num(h.percent) ?? 0), 0);
  const owner = String(r.owner_address ?? "");
  return {
    provider: "goplus",
    fetchedAt,
    isHoneypot: flag(r.is_honeypot),
    cannotBuy: flag(r.cannot_buy),
    cannotSellAll: flag(r.cannot_sell_all),
    buyTax: pct01(r.buy_tax),
    sellTax: pct01(r.sell_tax),
    isOpenSource: flag(r.is_open_source),
    isProxy: flag(r.is_proxy),
    isMintable: flag(r.is_mintable),
    ownerRenounced: owner === "" ? undefined : DEAD.test(owner),
    hiddenOwner: flag(r.hidden_owner),
    canTakeBackOwnership: flag(r.can_take_back_ownership),
    ownerChangeBalance: flag(r.owner_change_balance),
    selfDestruct: flag(r.selfdestruct),
    transferPausable: flag(r.transfer_pausable),
    blacklist: flag(r.is_blacklisted),
    slippageModifiable: flag(r.slippage_modifiable),
    tradingCooldown: flag(r.trading_cooldown),
    isAirdropScam: flag(r.is_airdrop_scam),
    holderCount: num(r.holder_count),
    top10Pct: holderPcts.length ? holderPcts.slice(0, 10).reduce((a, b) => a + b, 0) : undefined,
    topHolderPct: holderPcts.length ? Math.max(...holderPcts) : undefined,
    creatorPct: pct01(r.creator_percent),
    lpLockedPct: lpTotal > 0 ? (lpLocked / lpTotal) * 100 : undefined,
  };
}

// ── GoPlus (Solana) ──────────────────────────────────────────────────────
export type GoPlusSolResult = Record<string, unknown>;
const status = (v: unknown): boolean | undefined => {
  const s = (v as { status?: string } | undefined)?.status;
  return s === "1" ? true : s === "0" ? false : undefined;
};

export function normalizeGoPlusSolana(r: GoPlusSolResult, fetchedAt: string): SecuritySignals {
  const holders = (r.holders as { percent?: string; tag?: string; is_locked?: number }[] | undefined) ?? [];
  const pcts = holders.filter((h) => !h.is_locked).map((h) => (num(h.percent) ?? 0) * 100);
  const fee = r.transfer_fee as { fee_rate?: string } | undefined;
  return {
    provider: "goplus",
    fetchedAt,
    mintAuthority: status(r.mintable),
    freezeAuthority: status(r.freezable),
    metadataMutable: status(r.metadata_mutable),
    ownerChangeBalance: status(r.balance_mutable_authority),
    transferFeePct: fee?.fee_rate ? pct01(fee.fee_rate) : undefined,
    holderCount: num(r.holder_count),
    top10Pct: pcts.length ? pcts.slice(0, 10).reduce((a, b) => a + b, 0) : undefined,
    topHolderPct: pcts.length ? Math.max(...pcts) : undefined,
  };
}

function goplusHeaders(): Record<string, string> {
  const t = env().GOPLUS_ACCESS_TOKEN;
  return t ? { authorization: t } : {};
}

export async function goplusEvm(chainId: string, addresses: string[]): Promise<Record<string, GoPlusEvmResult>> {
  const chain = getChain(chainId);
  if (!chain?.evmChainId) return {};
  const out: Record<string, GoPlusEvmResult> = {};
  for (const batch of chunk(addresses, 20)) {
    const res = await fetchJson<{ code?: number; message?: string; result?: Record<string, GoPlusEvmResult> }>(
      `https://api.gopluslabs.io/api/v1/token_security/${chain.evmChainId}?contract_addresses=${batch.join(",")}`,
      { headers: goplusHeaders() },
    );
    if (res?.code !== 1 && res?.code !== undefined) throw new Error(`GoPlus error ${res.code}: ${res.message}`);
    for (const [k, v] of Object.entries(res?.result ?? {})) out[k.toLowerCase()] = v;
  }
  return out;
}

export async function goplusSolana(addresses: string[]): Promise<Record<string, GoPlusSolResult>> {
  const out: Record<string, GoPlusSolResult> = {};
  for (const batch of chunk(addresses, 10)) {
    const res = await fetchJson<{ code?: number; message?: string; result?: Record<string, GoPlusSolResult> }>(
      `https://api.gopluslabs.io/api/v1/solana/token_security?contract_addresses=${batch.join(",")}`,
      { headers: goplusHeaders() },
    );
    if (res?.code !== 1 && res?.code !== undefined) throw new Error(`GoPlus error ${res.code}: ${res.message}`);
    Object.assign(out, res?.result ?? {});
  }
  return out;
}

// ── RugCheck (Solana) ────────────────────────────────────────────────────
export interface RugcheckSummary {
  score?: number;
  score_normalised?: number;
  lpLockedPct?: number;
  risks?: { name: string; value?: string; description?: string; score?: number; level?: string }[];
}

export function normalizeRugcheck(r: RugcheckSummary, fetchedAt: string): SecuritySignals {
  const risks = (r.risks ?? []).map((x) => ({
    name: x.name,
    level: (x.level === "danger" ? "danger" : x.level === "warn" ? "warn" : "info") as "danger" | "warn" | "info",
    description: [x.description, x.value].filter(Boolean).join(" — ") || undefined,
  }));
  return {
    provider: "rugcheck",
    fetchedAt,
    lpLockedPct: num(r.lpLockedPct),
    mintAuthority: risks.some((x) => /mint authority/i.test(x.name)) ? true : undefined,
    freezeAuthority: risks.some((x) => /freeze authority/i.test(x.name)) ? true : undefined,
    providerRisks: risks,
    externalScore: num(r.score_normalised) !== undefined ? { name: "RugCheck score", value: num(r.score_normalised)!, scale: "0 (good) – 100 (bad), provider-defined" } : undefined,
  };
}

export async function rugcheck(mint: string): Promise<RugcheckSummary | null> {
  return fetchJson<RugcheckSummary>(`https://api.rugcheck.xyz/v1/tokens/${mint}/report/summary`, { allow404: true });
}

// ── Honeypot.is (EVM) ────────────────────────────────────────────────────
export interface HoneypotIsResult {
  honeypotResult?: { isHoneypot?: boolean; honeypotReason?: string };
  simulationSuccess?: boolean;
  simulationResult?: { buyTax?: number; sellTax?: number; transferTax?: number };
  holderAnalysis?: { holders?: string; successful?: string; failed?: string; siphoned?: string };
  contractCode?: { openSource?: boolean; rootOpenSource?: boolean; isProxy?: boolean };
  flags?: (string | { flag?: string; description?: string; severity?: string })[];
}

export function normalizeHoneypotIs(r: HoneypotIsResult, fetchedAt: string): SecuritySignals {
  const flags = (r.flags ?? []).map((f) => (typeof f === "string" ? { name: f, level: "warn" as const } : { name: f.flag ?? "flag", description: f.description, level: (f.severity === "critical" || f.severity === "high" ? "danger" : "warn") as "danger" | "warn" }));
  return {
    provider: "honeypot_is",
    fetchedAt,
    isHoneypot: r.simulationSuccess ? r.honeypotResult?.isHoneypot : undefined,
    buyTax: r.simulationSuccess ? num(r.simulationResult?.buyTax) : undefined,
    sellTax: r.simulationSuccess ? num(r.simulationResult?.sellTax) : undefined,
    transferFeePct: r.simulationSuccess ? num(r.simulationResult?.transferTax) : undefined,
    isOpenSource: r.contractCode?.openSource,
    isProxy: r.contractCode?.isProxy,
    providerRisks: flags.length ? flags : undefined,
  };
}

export async function honeypotIs(chainId: string, address: string): Promise<HoneypotIsResult | null> {
  const chain = getChain(chainId);
  if (!chain?.honeypotIsSupported || !chain.evmChainId) return null;
  const key = env().HONEYPOT_IS_API_KEY;
  return fetchJson<HoneypotIsResult>(`https://api.honeypot.is/v2/IsHoneypot?address=${address}&chainID=${chain.evmChainId}`, {
    headers: key ? { "X-API-KEY": key } : {},
    allow404: true,
  });
}
