/**
 * Early-attention trend score, version 2 (pure, no I/O).
 *
 * Two separate scores, then a combined one:
 *  - Market momentum (0–100): volume acceleration against a meaningful baseline, buy
 *    pressure, participation, liquidity and holder growth, and (capped) price movement.
 *  - Social momentum (0–100): genuine-mention and unique-author acceleration, source
 *    diversity and discussion depth, dampened for bot-like patterns. null when no social
 *    source has collected recently: unknown is never scored as zero activity.
 *
 * Rules that prevent misleading scores:
 *  - Acceleration needs a baseline. Our own recorded hourly volume is preferred; provider
 *    windows are used only when the token is old enough for them to mean something; the
 *    baseline has a floor so near-zero history cannot produce huge ratios.
 *  - Minimum liquidity and volume gates; suspicious volume and unreliable data cap the score.
 *  - Confidence (0–1) reflects data coverage, baseline quality, social availability and data
 *    quality, and scales the combined score, so missing data cannot produce a high score.
 */
import { clamp } from "@/lib/utils";

export const TREND_ENGINE_VERSION = "trend-2.0";

export const TREND_GATES = {
  minLiquidity: 10_000,
  minVolume1h: 2_000,
  baselineFloorUsd: 500, // per hour
  mentionBaselineFloor: 0.5, // per hour
  minBaselineSamples: 6,
  minBaselineSpanHours: 3,
};

export interface TrendInput {
  ageHours: number | null;
  liquidityUsd: number | null;
  volume1h: number | null;
  volume6h: number | null;
  volume24h: number | null;
  /** Median hourly volume from our own snapshots 1–24h ago, with sample count and span. */
  ownBaseline: { hourly: number; samples: number; spanHours: number } | null;
  buys1h: number | null;
  sells1h: number | null;
  traders1h: number | null;
  organicScore: number | null;
  priceChange1h: number | null;
  liquidityChangePct6h: number | null;
  holderGrowthPct24h: number | null;
  qualityScore: number | null;
  suspiciousVolume: boolean;

  /** True when at least one social source collected successfully in the last few hours. */
  socialAvailable: boolean;
  socialSourcesActive: string[];
  mentions1h: number | null;
  mentions24h: number | null;
  uniqueAuthors1h: number | null;
  uniqueAuthors24h: number | null;
  uniqueSources24h: number | null;
  totalMentions24hIncludingSpam: number | null;
  topAuthorShare24h: number | null; // largest single author's share of genuine mentions
  burstShare1h: number | null; // busiest 5-minute window's share of the last hour's mentions
  newAccountShare24h: number | null; // share of authors with accounts < 30 days old (where known)
}

export interface TrendComponent {
  key: string;
  group: "market" | "social";
  label: string;
  points: number;
  maxPoints: number;
  hasData: boolean;
  detail: string;
}

export interface TrendResult {
  score: number;
  marketScore: number;
  socialScore: number | null;
  confidence: number;
  coverage: number;
  baseline: "own-history" | "provider-window" | "none";
  components: TrendComponent[];
  flags: string[];
}

const has = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);
/** Ratio → 0..1 on a log scale; ≤1× is zero, `fullAt` is full credit. */
function accel(ratio: number, fullAt: number): number {
  if (!Number.isFinite(ratio) || ratio <= 1) return 0;
  return clamp(Math.log(ratio) / Math.log(fullAt), 0, 1);
}
const usd = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;
const r1 = (v: number) => Math.round(v * 10) / 10;

/** Hourly volume baseline and where it came from. */
export function volumeBaseline(i: Pick<TrendInput, "ownBaseline" | "ageHours" | "volume1h" | "volume6h" | "volume24h">): { hourly: number; kind: "own-history" | "provider-window"; detail: string } | null {
  const g = TREND_GATES;
  if (i.ownBaseline && i.ownBaseline.samples >= g.minBaselineSamples && i.ownBaseline.spanHours >= g.minBaselineSpanHours) {
    return { hourly: Math.max(g.baselineFloorUsd, i.ownBaseline.hourly), kind: "own-history", detail: `median of ${i.ownBaseline.samples} recorded hourly volumes over ${r1(i.ownBaseline.spanHours)}h` };
  }
  if (has(i.ageHours) && has(i.volume1h)) {
    if (i.ageHours >= 24 && has(i.volume24h)) return { hourly: Math.max(g.baselineFloorUsd, (i.volume24h - i.volume1h) / 23), kind: "provider-window", detail: "average of the previous 23h (provider)" };
    if (i.ageHours >= 6 && has(i.volume6h)) return { hourly: Math.max(g.baselineFloorUsd, (i.volume6h - i.volume1h) / 5), kind: "provider-window", detail: "average of the previous 5h (provider)" };
  }
  return null;
}

export function computeTrendScore(i: TrendInput): TrendResult {
  const comps: TrendComponent[] = [];
  const flags: string[] = [];
  const add = (c: TrendComponent) => comps.push({ ...c, points: r1(c.points) });

  // ───────────── Market momentum ─────────────
  const base = volumeBaseline(i);
  {
    let pts = 0;
    let detail = "Volume unavailable";
    let ok = false;
    if (has(i.volume1h) && base) {
      ok = true;
      const ratio = i.volume1h / base.hourly;
      pts = 35 * accel(ratio, 6) * clamp(i.volume1h / 20000, 0, 1);
      detail = `${usd(i.volume1h)} in the last hour vs ${usd(base.hourly)}/h baseline (${base.detail}) → ×${r1(ratio)}`;
    } else if (has(i.volume1h)) {
      detail = `No meaningful baseline yet${has(i.ageHours) ? ` (token is ${r1(i.ageHours)}h old)` : ""}: acceleration not scored`;
    }
    add({ key: "volumeAccel", group: "market", label: "Volume acceleration", points: pts, maxPoints: 35, hasData: ok, detail });
  }
  {
    const b = i.buys1h;
    const s = i.sells1h;
    const ok = has(b) && has(s) && b + s >= 30;
    const share = ok ? b! / (b! + s!) : null;
    add({
      key: "buyPressure", group: "market", label: "Buy pressure (1h)",
      points: share === null ? 0 : 15 * clamp((share - 0.5) / 0.2, 0, 1), maxPoints: 15, hasData: ok,
      detail: share === null ? (has(b) && has(s) ? `Only ${b! + s!} transactions in 1h (need 30)` : "Transaction counts unavailable") : `${Math.round(share * 100)}% of ${b! + s!} transactions were buys`,
    });
  }
  {
    const tx = has(i.buys1h) && has(i.sells1h) ? i.buys1h + i.sells1h : null;
    const n = has(i.traders1h) ? i.traders1h : tx;
    const organic = has(i.organicScore) ? clamp(i.organicScore / 100, 0.3, 1) : 1;
    add({
      key: "participation", group: "market", label: "Participation (1h)",
      points: n === null ? 0 : 15 * clamp(Math.log1p(n) / Math.log1p(300), 0, 1) * organic, maxPoints: 15, hasData: n !== null,
      detail: n === null ? "Trader counts unavailable" : `${n} ${has(i.traders1h) ? "unique traders" : "transactions"}${has(i.organicScore) ? `, organic score ${Math.round(i.organicScore)}` : ""}`,
    });
  }
  add({
    key: "liquidityGrowth", group: "market", label: "Liquidity growth (6h)",
    points: has(i.liquidityChangePct6h) ? 15 * clamp(i.liquidityChangePct6h / 100, 0, 1) : 0, maxPoints: 15, hasData: has(i.liquidityChangePct6h),
    detail: has(i.liquidityChangePct6h) ? `${i.liquidityChangePct6h >= 0 ? "+" : ""}${r1(i.liquidityChangePct6h)}% over ~6h` : "Not enough liquidity history yet",
  });
  add({
    key: "holderGrowth", group: "market", label: "Holder growth (24h)",
    points: has(i.holderGrowthPct24h) ? 10 * clamp(i.holderGrowthPct24h / 50, 0, 1) : 0, maxPoints: 10, hasData: has(i.holderGrowthPct24h),
    detail: has(i.holderGrowthPct24h) ? `${i.holderGrowthPct24h >= 0 ? "+" : ""}${r1(i.holderGrowthPct24h)}% in 24h` : "Holder history unavailable",
  });
  add({
    key: "priceMove", group: "market", label: "Price movement (1h, capped)",
    points: has(i.priceChange1h) ? 10 * clamp(i.priceChange1h / 50, 0, 1) : 0, maxPoints: 10, hasData: has(i.priceChange1h),
    detail: has(i.priceChange1h) ? `${i.priceChange1h >= 0 ? "+" : ""}${r1(i.priceChange1h)}% (full credit at +50%)` : "No price change data",
  });

  const marketComps = comps.filter((c) => c.group === "market");
  let market = marketComps.reduce((s, c) => s + c.points, 0);
  const lowActivity = !has(i.liquidityUsd) || !has(i.volume1h) || i.liquidityUsd < TREND_GATES.minLiquidity || i.volume1h < TREND_GATES.minVolume1h;
  if (lowActivity) {
    market = Math.min(market, 15);
    flags.push(`Below minimum activity (liquidity ≥ ${usd(TREND_GATES.minLiquidity)}, 1h volume ≥ ${usd(TREND_GATES.minVolume1h)}): market score capped at 15`);
  }
  const turnover = has(i.volume24h) && has(i.liquidityUsd) && i.liquidityUsd > 0 ? i.volume24h / i.liquidityUsd : null;
  if (i.suspiciousVolume || (turnover !== null && turnover > 30) || (has(i.organicScore) && i.organicScore < 20)) {
    market *= 0.3;
    flags.push(`Suspicious volume${turnover !== null && turnover > 30 ? ` (24h volume ${Math.round(turnover)}× liquidity)` : ""}${has(i.organicScore) && i.organicScore < 20 ? ` (organic score ${Math.round(i.organicScore)})` : ""}: market score reduced 70%`);
  }

  // ───────────── Social momentum ─────────────
  let social: number | null = null;
  if (i.socialAvailable && has(i.mentions1h) && has(i.mentions24h)) {
    const m1 = i.mentions1h;
    const prevRate = Math.max(TREND_GATES.mentionBaselineFloor, (i.mentions24h - m1) / 23);
    const ratio = m1 / prevRate;
    add({
      key: "mentionAccel", group: "social", label: "Mention acceleration",
      points: m1 >= 3 ? 35 * accel(ratio, 8) * clamp(m1 / 8, 0, 1) : 0, maxPoints: 35, hasData: true,
      detail: `${m1} genuine mentions in 1h vs ${r1(prevRate)}/h before${m1 < 3 ? " (need ≥ 3)" : ` → ×${r1(ratio)}`}`,
    });
    const a1 = i.uniqueAuthors1h ?? 0;
    const aPrev = Math.max(TREND_GATES.mentionBaselineFloor, Math.max(0, (i.uniqueAuthors24h ?? 0) - a1) / 23);
    add({
      key: "authorGrowth", group: "social", label: "Unique-author growth",
      points: a1 >= 3 ? 25 * accel(a1 / aPrev, 6) * clamp(a1 / 6, 0, 1) : 0, maxPoints: 25, hasData: true,
      detail: `${a1} distinct authors in 1h vs ${r1(aPrev)}/h before`,
    });
    const src = i.uniqueSources24h ?? 0;
    add({ key: "sourceDiversity", group: "social", label: "Source diversity", points: [0, 5, 10, 13, 15][Math.min(4, src)], maxPoints: 15, hasData: true, detail: `Discussed on ${src} platform${src === 1 ? "" : "s"} in 24h` });
    const depth = Math.min(i.mentions24h, (i.uniqueAuthors24h ?? 0) * 3);
    add({ key: "discussionDepth", group: "social", label: "Discussion depth (24h)", points: 25 * clamp(Math.log1p(depth) / Math.log1p(100), 0, 1), maxPoints: 25, hasData: true, detail: `${i.mentions24h} genuine mentions from ${i.uniqueAuthors24h ?? 0} authors` });

    social = comps.filter((c) => c.group === "social").reduce((s, c) => s + c.points, 0);
    // Bot-like patterns
    if (has(i.totalMentions24hIncludingSpam) && i.totalMentions24hIncludingSpam >= 5) {
      const spamRatio = 1 - i.mentions24h / i.totalMentions24hIncludingSpam;
      if (spamRatio > 0.3) {
        social *= clamp(1 - spamRatio, 0.1, 1);
        flags.push(`${Math.round(spamRatio * 100)}% of mentions were filtered as spam or duplicates`);
      }
    }
    if (has(i.topAuthorShare24h) && i.mentions24h >= 5 && i.topAuthorShare24h > 0.4) {
      social *= 0.5;
      flags.push(`One author wrote ${Math.round(i.topAuthorShare24h * 100)}% of mentions (coordinated or bot-like)`);
    }
    if (has(i.burstShare1h) && m1 >= 5 && i.burstShare1h > 0.6) {
      social *= 0.6;
      flags.push(`${Math.round(i.burstShare1h * 100)}% of the last hour's mentions arrived within 5 minutes (burst)`);
    }
    if (has(i.newAccountShare24h) && i.newAccountShare24h > 0.5) {
      social *= 0.6;
      flags.push(`${Math.round(i.newAccountShare24h * 100)}% of authors have accounts under 30 days old`);
    }
  } else {
    for (const [key, label, max] of [["mentionAccel", "Mention acceleration", 35], ["authorGrowth", "Unique-author growth", 25], ["sourceDiversity", "Source diversity", 15], ["discussionDepth", "Discussion depth (24h)", 25]] as const) {
      add({ key, group: "social", label, points: 0, maxPoints: max, hasData: false, detail: "Unknown: no social source has collected recently" });
    }
    flags.push("Social activity unknown (no social source collecting): score uses market data only and is capped");
  }

  // ───────────── Confidence and combination ─────────────
  const mMax = marketComps.reduce((s, c) => s + c.maxPoints, 0);
  const mCov = marketComps.filter((c) => c.hasData).reduce((s, c) => s + c.maxPoints, 0) / mMax;
  const baseFactor = base?.kind === "own-history" ? 1 : base ? 0.8 : 0.5;
  const quality = has(i.qualityScore) ? i.qualityScore : 0.7;
  const confidence = clamp(mCov * baseFactor * (social === null ? 0.7 : 1) * (0.4 + 0.6 * quality), 0, 1);

  let score = social === null ? Math.min(80, market * 0.8) : 0.6 * market + 0.4 * social;
  score *= 0.5 + 0.5 * confidence;
  if (has(i.qualityScore) && i.qualityScore < 0.6) {
    score = Math.min(score, 20);
    flags.push(`Unreliable data (quality ${Math.round(i.qualityScore * 100)}%): score capped at 20`);
  }
  if (!base && has(i.volume1h)) flags.push("No meaningful volume baseline yet: acceleration not scored");

  const allMax = comps.reduce((s, c) => s + c.maxPoints, 0);
  const coverage = comps.filter((c) => c.hasData).reduce((s, c) => s + c.maxPoints, 0) / allMax;
  return {
    score: r1(clamp(score, 0, 100)),
    marketScore: r1(clamp(market, 0, 100)),
    socialScore: social === null ? null : r1(clamp(social, 0, 100)),
    confidence: Math.round(confidence * 100) / 100,
    coverage: Math.round(coverage * 100) / 100,
    baseline: base?.kind ?? "none",
    components: comps,
    flags,
  };
}
