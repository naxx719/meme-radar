/**
 * Memecoin risk engine.
 *
 * Principles:
 *  - Every warning carries a code, a severity, a plain-language explanation, the evidence
 *    (actual values) and the data source.
 *  - "LOW" means *low detected risk*, never "safe". It requires market data and data from
 *    at least one security provider or holder data; otherwise the result is
 *    INSUFFICIENT_DATA (unless serious problems were already found).
 *  - Third-party scores are inputs, not verdicts: a good external score never removes or
 *    reduces a warning raised by another check.
 */
import type { ImpersonationMatch } from "./impersonation";

export const RISK_ENGINE_VERSION = "risk-1.1";

export type Severity = "critical" | "high" | "medium" | "low" | "info";
export type RiskLevel = "LOW" | "MODERATE" | "HIGH" | "INSUFFICIENT_DATA";

export interface RiskFactor {
  code: string;
  severity: Severity;
  title: string;
  detail: string;
  source: string;
  evidence?: Record<string, string | number | boolean | null>;
}

/** Security data from any provider, normalised. Percentages are 0–100. */
export interface SecuritySignals {
  provider: string;
  fetchedAt: string;
  isHoneypot?: boolean;
  cannotBuy?: boolean;
  cannotSellAll?: boolean;
  buyTax?: number;
  sellTax?: number;
  isOpenSource?: boolean;
  isProxy?: boolean;
  isMintable?: boolean;
  ownerRenounced?: boolean;
  hiddenOwner?: boolean;
  canTakeBackOwnership?: boolean;
  ownerChangeBalance?: boolean;
  selfDestruct?: boolean;
  transferPausable?: boolean;
  blacklist?: boolean;
  slippageModifiable?: boolean;
  tradingCooldown?: boolean;
  mintAuthority?: boolean; // Solana
  freezeAuthority?: boolean; // Solana
  metadataMutable?: boolean;
  transferFeePct?: number;
  holderCount?: number;
  top10Pct?: number; // excludes LP / burn / locked addresses where the provider tags them
  topHolderPct?: number;
  creatorPct?: number;
  lpLockedPct?: number;
  isAirdropScam?: boolean;
  providerRisks?: { name: string; level: "danger" | "warn" | "info"; description?: string }[];
  externalScore?: { name: string; value: number; scale: string }; // shown, never decisive
}

export interface RiskInput {
  now?: Date;
  symbol: string;
  name: string;
  launchedAt?: Date | null;
  priceUsd?: number | null;
  liquidityUsd?: number | null;
  marketCap?: number | null;
  fdv?: number | null;
  volume24h?: number | null;
  priceChange1h?: number | null;
  buys24h?: number | null;
  sells24h?: number | null;
  hasSocialLinks?: boolean;
  liquidityHistory?: { ts: Date; liquidityUsd: number }[]; // ascending
  holderData?: { holderCount?: number | null; top10Pct?: number | null; topHolderPct?: number | null; source: string } | null;
  security: SecuritySignals[];
  social?: { mentions24h: number; spamMentions24h: number } | null;
  impersonation?: ImpersonationMatch[];
}

export interface RiskCheckGroup {
  group: "market" | "liquidity_history" | "contract_security" | "holders" | "social" | "identity";
  hasData: boolean;
  sources: string[];
}

export interface RiskResult {
  level: RiskLevel;
  score: number;
  coverage: number;
  factors: RiskFactor[];
  checks: RiskCheckGroup[];
  summary: string;
  contract?: ContractFacts;
}

/** Per-token contract facts for compact display. null = no provider reported it. */
export interface ContractFacts {
  contractVerified: boolean | null; // EVM source verified
  mintRevoked: boolean | null; // Solana
  freezeRevoked: boolean | null; // Solana
  honeypot: boolean | null;
  lpLockedPct: number | null;
  top10HolderPct: number | null;
  riskFlags: string[];
}

/**
 * Collapse provider signals into card-level facts. Any negative report wins over positive ones
 * (e.g. one provider seeing a mint authority means "not revoked").
 */
export function contractFacts(security: SecuritySignals[], factors: RiskFactor[], holderTop10?: number | null): ContractFacts {
  const tri = (vals: (boolean | undefined)[], badWhen: boolean): boolean | null => {
    const known = vals.filter((v): v is boolean => typeof v === "boolean");
    if (!known.length) return null;
    return known.some((v) => v === badWhen) ? badWhen : !badWhen;
  };
  const os = tri(security.map((x) => x.isOpenSource), false);
  const mint = tri(security.map((x) => x.mintAuthority), true);
  const freeze = tri(security.map((x) => x.freezeAuthority), true);
  const lp = security.map((x) => x.lpLockedPct).filter(has);
  const top10 = security.map((x) => x.top10Pct).filter(has);
  const order: Severity[] = ["critical", "high"];
  const flags = factors
    .filter((f) => order.includes(f.severity))
    .sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity))
    .map((f) => f.title);
  return {
    contractVerified: os,
    mintRevoked: mint === null ? null : !mint,
    freezeRevoked: freeze === null ? null : !freeze,
    honeypot: tri(security.map((x) => x.isHoneypot), true),
    lpLockedPct: lp.length ? Math.max(...lp) : null,
    top10HolderPct: has(holderTop10) ? holderTop10 : top10.length ? top10[0] : null,
    riskFlags: [...new Set(flags)].slice(0, 4),
  };
}

const SEVERITY_POINTS: Record<Severity, number> = { critical: 45, high: 22, medium: 10, low: 4, info: 0 };
const has = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);
const pct = (v: number) => `${v.toFixed(v < 10 ? 1 : 0)}%`;
const usd = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

export function assessRisk(input: RiskInput): RiskResult {
  const now = (input.now ?? new Date()).getTime();
  const factors: RiskFactor[] = [];
  const add = (f: RiskFactor) => factors.push(f);
  const sec = input.security;
  const anySec = <K extends keyof SecuritySignals>(k: K) => sec.find((s) => s[k] !== undefined && s[k] !== null);
  const secTrue = (k: keyof SecuritySignals) => sec.filter((s) => s[k] === true);

  // ── Market / liquidity ────────────────────────────────────────────────
  const hasMarket = has(input.liquidityUsd) || has(input.marketCap) || has(input.priceUsd);
  if (has(input.liquidityUsd)) {
    const liq = input.liquidityUsd;
    if (liq < 10000) {
      add({ code: "LOW_LIQUIDITY", severity: "high", title: "Extremely low liquidity", detail: `Pool liquidity is ${usd(liq)}. Small trades can move the price sharply and exiting a position may be difficult.`, source: "market data", evidence: { liquidityUsd: Math.round(liq) } });
    } else if (liq < 50000) {
      add({ code: "THIN_LIQUIDITY", severity: "medium", title: "Thin liquidity", detail: `Pool liquidity is ${usd(liq)}, which is thin for anything but very small trades.`, source: "market data", evidence: { liquidityUsd: Math.round(liq) } });
    }
    const cap = has(input.marketCap) ? input.marketCap : has(input.fdv) ? input.fdv : null;
    if (cap && cap > 0 && liq / cap < 0.02 && cap > 100000) {
      add({ code: "LOW_LIQ_TO_MCAP", severity: "medium", title: "Liquidity small relative to market cap", detail: `Liquidity is only ${pct((liq / cap) * 100)} of the ${has(input.marketCap) ? "market cap" : "FDV"}. The quoted valuation may not be realisable.`, source: "market data", evidence: { liquidityUsd: Math.round(liq), cap: Math.round(cap) } });
    }
    if (has(input.volume24h) && liq > 0 && input.volume24h / liq > 30) {
      add({ code: "VOLUME_LIQ_ANOMALY", severity: "medium", title: "Volume far exceeds liquidity", detail: `24h volume is ${Math.round(input.volume24h / liq)}× pool liquidity. This can indicate wash trading or bot activity.`, source: "market data", evidence: { volume24h: Math.round(input.volume24h), liquidityUsd: Math.round(liq) } });
    }
  }
  if (has(input.fdv) && has(input.marketCap) && input.marketCap > 0 && input.fdv / input.marketCap > 5) {
    add({ code: "LOW_CIRCULATING", severity: "medium", title: "Large share of supply not circulating", detail: `FDV is ${(input.fdv / input.marketCap).toFixed(1)}× market cap; future unlocks or minting could dilute holders.`, source: "market data" });
  }
  if (has(input.priceChange1h) && input.priceChange1h > 300) {
    add({ code: "PRICE_SPIKE", severity: "medium", title: "Extreme short-term price spike", detail: `Price moved ${pct(input.priceChange1h)} in one hour. Spikes like this often reverse sharply.`, source: "market data" });
  }
  if (has(input.buys24h) && has(input.sells24h)) {
    if (input.buys24h >= 50 && input.sells24h === 0) {
      add({ code: "NO_SELLS", severity: "high", title: "Buys but no sells", detail: `${input.buys24h} buys and 0 sells in 24h. This pattern is consistent with a honeypot (selling blocked).`, source: "market data", evidence: { buys24h: input.buys24h, sells24h: 0 } });
    } else if (input.buys24h + input.sells24h >= 100 && input.sells24h / (input.buys24h + input.sells24h) < 0.05) {
      add({ code: "FEW_SELLS", severity: "medium", title: "Very few sells", detail: `Only ${input.sells24h} of ${input.buys24h + input.sells24h} transactions in 24h were sells.`, source: "market data" });
    }
  }
  if (input.launchedAt) {
    const ageH = (now - input.launchedAt.getTime()) / 3600000;
    if (ageH < 1) add({ code: "VERY_NEW", severity: "medium", title: "Launched less than an hour ago", detail: "There is almost no trading history; most checks are less reliable this early.", source: "market data" });
    else if (ageH < 24) add({ code: "NEW_TOKEN", severity: "low", title: "Launched within 24 hours", detail: `The token is ${Math.round(ageH)}h old; limited history.`, source: "market data" });
  }
  if (input.hasSocialLinks === false) {
    add({ code: "NO_SOCIALS", severity: "low", title: "No website or social links", detail: "No official website or social profiles were found in provider metadata.", source: "token metadata" });
  }

  // ── Liquidity history ────────────────────────────────────────────────
  const hist = input.liquidityHistory ?? [];
  const hasHistory = hist.length >= 2;
  if (hasHistory) {
    const latest = hist[hist.length - 1];
    const windowStart = latest.ts.getTime() - 6 * 3600000;
    const inWindow = hist.filter((p) => p.ts.getTime() >= windowStart);
    const peak = inWindow.reduce((m, p) => Math.max(m, p.liquidityUsd), 0);
    if (peak > 5000) {
      const drop = ((peak - latest.liquidityUsd) / peak) * 100;
      if (drop >= 60) add({ code: "LIQUIDITY_PULLED", severity: "critical", title: "Liquidity collapsed", detail: `Liquidity fell ${pct(drop)} from ${usd(peak)} to ${usd(latest.liquidityUsd)} within ~6h. This is consistent with liquidity being removed (a possible rug pull).`, source: "liquidity history", evidence: { peak: Math.round(peak), now: Math.round(latest.liquidityUsd) } });
      else if (drop >= 30) add({ code: "LIQUIDITY_DROP", severity: "high", title: "Sudden liquidity decrease", detail: `Liquidity fell ${pct(drop)} from ${usd(peak)} to ${usd(latest.liquidityUsd)} within ~6h.`, source: "liquidity history", evidence: { peak: Math.round(peak), now: Math.round(latest.liquidityUsd) } });
    }
  }

  // ── Contract security ────────────────────────────────────────────────
  const hasSecurity = sec.length > 0;
  const hp = secTrue("isHoneypot");
  if (hp.length) add({ code: "HONEYPOT", severity: "critical", title: "Honeypot detected", detail: "A security provider's simulation indicates the token cannot be sold after buying.", source: hp.map((s) => s.provider).join(", ") });
  const cs = secTrue("cannotSellAll");
  if (cs.length) add({ code: "CANNOT_SELL_ALL", severity: "high", title: "Holders cannot sell their full balance", detail: "The contract restricts selling the entire balance.", source: cs.map((s) => s.provider).join(", ") });
  const cb = secTrue("cannotBuy");
  if (cb.length) add({ code: "CANNOT_BUY", severity: "medium", title: "Buying restricted", detail: "The contract restricts buying.", source: cb.map((s) => s.provider).join(", ") });
  const maxTax = Math.max(...sec.map((s) => Math.max(s.buyTax ?? 0, s.sellTax ?? 0, s.transferFeePct ?? 0)), 0);
  if (maxTax > 30) add({ code: "EXTREME_TAX", severity: "critical", title: "Extreme transaction tax", detail: `Buy/sell/transfer tax up to ${pct(maxTax)}.`, source: sec.filter((s) => Math.max(s.buyTax ?? 0, s.sellTax ?? 0, s.transferFeePct ?? 0) === maxTax).map((s) => s.provider).join(", ") });
  else if (maxTax > 10) add({ code: "HIGH_TAX", severity: "high", title: "High transaction tax", detail: `Buy/sell/transfer tax up to ${pct(maxTax)}.`, source: "security providers" });
  else if (maxTax > 5) add({ code: "TAX", severity: "low", title: "Transaction tax", detail: `Buy/sell tax up to ${pct(maxTax)}.`, source: "security providers" });

  const os = anySec("isOpenSource");
  if (os && os.isOpenSource === false) add({ code: "UNVERIFIED_CONTRACT", severity: "high", title: "Contract source not verified", detail: "The contract's source code is not verified on the block explorer, so its behaviour cannot be reviewed.", source: os.provider });
  const px = secTrue("isProxy");
  if (px.length) add({ code: "PROXY", severity: "medium", title: "Upgradeable proxy contract", detail: "The contract logic can be replaced by whoever controls the proxy.", source: px[0].provider });

  const ownerNotRenounced = !sec.some((s) => s.ownerRenounced === true);
  const mint = secTrue("isMintable");
  if (mint.length && ownerNotRenounced) add({ code: "MINTABLE", severity: "high", title: "Supply can be increased", detail: "The owner can mint new tokens, diluting holders.", source: mint[0].provider });
  const ma = secTrue("mintAuthority");
  if (ma.length) add({ code: "MINT_AUTHORITY", severity: "high", title: "Mint authority not revoked", detail: "A mint authority still exists and can create new supply.", source: ma[0].provider });
  const fa = secTrue("freezeAuthority");
  if (fa.length) add({ code: "FREEZE_AUTHORITY", severity: "high", title: "Freeze authority not revoked", detail: "An authority can freeze holder token accounts, preventing transfers or sales.", source: fa[0].provider });

  const perms: [keyof SecuritySignals, string, Severity][] = [
    ["hiddenOwner", "Hidden owner", "high"],
    ["canTakeBackOwnership", "Ownership can be reclaimed after renouncing", "high"],
    ["ownerChangeBalance", "Owner can change holder balances", "critical"],
    ["selfDestruct", "Contract can self-destruct", "high"],
    ["transferPausable", "Transfers can be paused", "medium"],
    ["blacklist", "Owner can blacklist addresses", "medium"],
    ["slippageModifiable", "Tax can be changed by the owner", "medium"],
    ["tradingCooldown", "Trading cooldown enforced", "low"],
    ["metadataMutable", "Token metadata can be changed", "low"],
    ["isAirdropScam", "Flagged as airdrop scam", "critical"],
  ];
  for (const [k, title, severity] of perms) {
    const hits = secTrue(k);
    if (hits.length) add({ code: `PERM_${String(k).replace(/[A-Z]/g, (c) => "_" + c).toUpperCase()}`, severity, title, detail: `${title} (reported by ${hits.map((h) => h.provider).join(", ")}).`, source: hits.map((h) => h.provider).join(", ") });
  }
  for (const s of sec) {
    for (const r of s.providerRisks ?? []) {
      if (r.level === "info") continue;
      // Avoid duplicating checks already covered by structured fields
      if (/freeze|mint authority|honeypot/i.test(r.name) && factors.some((f) => /FREEZE|MINT|HONEYPOT/.test(f.code))) continue;
      add({ code: `PROVIDER_${s.provider.toUpperCase()}`, severity: r.level === "danger" ? "high" : "medium", title: r.name, detail: r.description || `${s.provider} reports: ${r.name}`, source: s.provider });
    }
  }
  const lp = anySec("lpLockedPct");
  if (lp && has(lp.lpLockedPct) && lp.lpLockedPct < 50 && has(input.liquidityUsd) && input.liquidityUsd > 1000) {
    add({ code: "LP_UNLOCKED", severity: "medium", title: "Most liquidity is not locked or burned", detail: `Only ${pct(lp.lpLockedPct)} of LP tokens are locked/burned, so liquidity can be withdrawn.`, source: lp.provider });
  }

  // ── Holders ──────────────────────────────────────────────────────────
  const top10 = input.holderData?.top10Pct ?? anySec("top10Pct")?.top10Pct;
  const top1 = input.holderData?.topHolderPct ?? anySec("topHolderPct")?.topHolderPct;
  const creator = anySec("creatorPct");
  const holderSource = input.holderData?.source ?? anySec("top10Pct")?.provider ?? anySec("topHolderPct")?.provider ?? "security providers";
  const hasHolders = has(top10) || has(top1) || has(input.holderData?.holderCount) || has(anySec("holderCount")?.holderCount);
  if (has(top10)) {
    if (top10 > 50) add({ code: "HOLDER_CONCENTRATION", severity: "high", title: "Highly concentrated ownership", detail: `Top 10 holders control ${pct(top10)} of supply. Coordinated selling could crash the price.`, source: holderSource, evidence: { top10Pct: Math.round(top10 * 10) / 10 } });
    else if (top10 > 30) add({ code: "HOLDER_CONCENTRATION", severity: "medium", title: "Concentrated ownership", detail: `Top 10 holders control ${pct(top10)} of supply.`, source: holderSource, evidence: { top10Pct: Math.round(top10 * 10) / 10 } });
  }
  if (has(top1) && top1 > 15) add({ code: "WHALE_HOLDER", severity: top1 > 30 ? "high" : "medium", title: "Single wallet holds a large share", detail: `The largest non-LP holder has ${pct(top1)} of supply.`, source: holderSource });
  if (creator && has(creator.creatorPct) && creator.creatorPct > 10) add({ code: "CREATOR_HOLDINGS", severity: creator.creatorPct > 30 ? "high" : "medium", title: "Creator holds a large share (possible insider concentration)", detail: `The deployer wallet holds ${pct(creator.creatorPct)} of supply.`, source: creator.provider });
  const hc = input.holderData?.holderCount ?? anySec("holderCount")?.holderCount;
  if (has(hc) && hc < 50 && input.launchedAt && now - input.launchedAt.getTime() > 24 * 3600000) {
    add({ code: "FEW_HOLDERS", severity: "medium", title: "Very few holders", detail: `Only ${hc} holders after more than a day of trading.`, source: holderSource });
  }

  // ── Social ───────────────────────────────────────────────────────────
  const hasSocial = !!input.social && input.social.mentions24h + input.social.spamMentions24h > 0;
  if (input.social) {
    const total = input.social.mentions24h + input.social.spamMentions24h;
    if (total >= 10 && input.social.spamMentions24h / total > 0.5) {
      add({ code: "FAKE_ENGAGEMENT", severity: "medium", title: "Possible fake social engagement", detail: `${Math.round((input.social.spamMentions24h / total) * 100)}% of ${total} mentions in 24h were duplicates or looked like spam/bot posts.`, source: "social analysis" });
    }
  }

  // ── Identity ─────────────────────────────────────────────────────────
  for (const m of input.impersonation ?? []) {
    add({ code: "IMPERSONATION", severity: m.severity, title: m.title, detail: m.detail, source: "known-token registry" });
  }

  // ── Scoring & level ──────────────────────────────────────────────────
  const checks: RiskCheckGroup[] = [
    { group: "market", hasData: hasMarket, sources: hasMarket ? ["market data"] : [] },
    { group: "liquidity_history", hasData: hasHistory, sources: hasHistory ? ["own history"] : [] },
    { group: "contract_security", hasData: hasSecurity, sources: sec.map((s) => s.provider) },
    { group: "holders", hasData: hasHolders, sources: hasHolders ? [holderSource] : [] },
    { group: "social", hasData: hasSocial, sources: hasSocial ? ["social analysis"] : [] },
    { group: "identity", hasData: true, sources: ["known-token registry"] },
  ];
  const weights = { market: 3, liquidity_history: 1, contract_security: 3, holders: 2, social: 1, identity: 0.5 };
  const totalW = Object.values(weights).reduce((a, b) => a + b, 0);
  const coverage = checks.reduce((s, c) => s + (c.hasData ? weights[c.group] : 0), 0) / totalW;

  const score = Math.min(100, factors.reduce((s, f) => s + SEVERITY_POINTS[f.severity], 0));
  const count = (sv: Severity) => factors.filter((f) => f.severity === sv).length;
  const critical = count("critical");
  const high = count("high");
  const medium = count("medium");

  let level: RiskLevel;
  if (critical > 0 || high >= 2 || score >= 50) level = "HIGH";
  else if (high === 1 || medium >= 2 || score >= 20) level = "MODERATE";
  else level = "LOW";

  // "Low detected risk" needs evidence: market data plus security or holder data.
  if (level === "LOW" && !(hasMarket && (hasSecurity || hasHolders))) level = "INSUFFICIENT_DATA";
  if (level === "MODERATE" && !hasMarket && !hasSecurity) level = "INSUFFICIENT_DATA";

  factors.sort((a, b) => SEVERITY_POINTS[b.severity] - SEVERITY_POINTS[a.severity]);

  const missing = checks.filter((c) => !c.hasData).map((c) => c.group.replace("_", " "));
  const summary =
    level === "INSUFFICIENT_DATA"
      ? `Not enough data for a meaningful assessment (missing: ${missing.join(", ") || "n/a"}).`
      : level === "LOW"
        ? `No major warning signs were detected in the available data${missing.length ? ` (not checked: ${missing.join(", ")})` : ""}. This is not a guarantee of safety.`
        : `${critical ? `${critical} critical, ` : ""}${high} high and ${medium} medium severity warning${high + medium + critical === 1 ? "" : "s"} detected.`;

  return { level, score, coverage: Math.round(coverage * 100) / 100, factors, checks, summary };
}

export const RISK_LABELS: Record<RiskLevel, string> = {
  LOW: "Low detected risk",
  MODERATE: "Moderate detected risk",
  HIGH: "High detected risk",
  INSUFFICIENT_DATA: "Insufficient data",
};
