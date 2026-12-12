/**
 * Early-attention trend score (0–100).
 *
 * Design rules (from the product spec):
 *  - Transparent: every point comes from a named component with its raw inputs.
 *  - Not price-driven: price movement is capped at 10 of 100 points.
 *  - Spam resistant: only "genuine" mentions (not duplicate, spam score below threshold) are
 *    counted, unique authors weigh as much as raw mentions, and a high spam ratio dampens
 *    every social component.
 *  - Missing data scores 0 for that component (never imputed), and coverage reports how much
 *    of the model had data, so a high score cannot come from guesses.
 */
import { clamp } from "@/lib/utils";

export const TREND_ENGINE_VERSION = "trend-1.0";

export interface TrendInput {
  // Social (genuine counts unless stated)
  mentions1h: number | null; // null = no social source configured/available
  mentions24h: number | null;
  uniqueAuthors1h: number | null;
  uniqueAuthors24h: number | null;
  uniqueSources24h: number | null; // distinct platforms (X, Reddit, YouTube, ...)
  totalMentions24hIncludingSpam: number | null;
  // Market
  volume1h: number | null;
  volume24h: number | null;
  liquidityUsd: number | null;
  liquidityChangePct6h: number | null; // from own liquidity history
  holderGrowthPct24h: number | null; // from holder snapshots
  priceChange1h: number | null;
}

export interface TrendComponent {
  key: string;
  label: string;
  points: number;
  maxPoints: number;
  hasData: boolean;
  detail: string;
}

export interface TrendResult {
  score: number;
  coverage: number; // share of max points whose inputs were available
  components: TrendComponent[];
  flags: string[];
}

/** Ratio → 0..1 on a log scale, where `fullAt` (e.g. 8×) is full credit and ≤1× is zero. */
function accel(ratio: number, fullAt: number): number {
  if (!Number.isFinite(ratio) || ratio <= 1) return 0;
  return clamp(Math.log(ratio) / Math.log(fullAt), 0, 1);
}

const has = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);

export function computeTrendScore(i: TrendInput): TrendResult {
  const components: TrendComponent[] = [];
  const flags: string[] = [];

  // Spam dampening for social components
  let spamFactor = 1;
  if (has(i.totalMentions24hIncludingSpam) && has(i.mentions24h) && i.totalMentions24hIncludingSpam >= 5) {
    const spamRatio = 1 - i.mentions24h / i.totalMentions24hIncludingSpam;
    if (spamRatio > 0.3) {
      spamFactor = clamp(1 - spamRatio, 0.1, 1);
      flags.push(`${Math.round(spamRatio * 100)}% of mentions were filtered as spam/duplicates`);
    }
  }

  // 1. Mention acceleration (25)
  {
    const ok = has(i.mentions1h) && has(i.mentions24h);
    let pts = 0;
    let detail = "No social data available";
    if (ok) {
      const baseline = (i.mentions24h! - i.mentions1h!) / 23; // previous 23h hourly average
      const ratio = (i.mentions1h! + 1) / (baseline + 1);
      const confidence = clamp(i.mentions1h! / 5, 0, 1); // need ~5 genuine mentions in the hour for full credit
      pts = 25 * accel(ratio, 8) * confidence * spamFactor;
      detail = `${i.mentions1h} genuine mentions in last 1h vs ${baseline.toFixed(1)}/h baseline (×${ratio.toFixed(1)})`;
    }
    components.push({ key: "mentionAccel", label: "Mention acceleration", points: pts, maxPoints: 25, hasData: ok, detail });
  }

  // 2. Unique author growth (15)
  {
    const ok = has(i.uniqueAuthors1h) && has(i.uniqueAuthors24h);
    let pts = 0;
    let detail = "No social data available";
    if (ok) {
      const baseline = Math.max(0, i.uniqueAuthors24h! - i.uniqueAuthors1h!) / 23;
      const ratio = (i.uniqueAuthors1h! + 1) / (baseline + 1);
      const confidence = clamp(i.uniqueAuthors1h! / 4, 0, 1);
      pts = 15 * accel(ratio, 6) * confidence * spamFactor;
      detail = `${i.uniqueAuthors1h} unique authors in last 1h vs ${baseline.toFixed(1)}/h baseline`;
    }
    components.push({ key: "authorGrowth", label: "Unique-author growth", points: pts, maxPoints: 15, hasData: ok, detail });
  }

  // 3. Source diversity (10)
  {
    const ok = has(i.uniqueSources24h);
    const n = i.uniqueSources24h ?? 0;
    const pts = ok ? [0, 3, 6, 8, 10][Math.min(4, n)] * spamFactor : 0;
    components.push({
      key: "sourceDiversity",
      label: "Source diversity",
      points: pts,
      maxPoints: 10,
      hasData: ok,
      detail: ok ? `Discussed on ${n} independent platform${n === 1 ? "" : "s"} in 24h` : "No social data available",
    });
  }

  // 4. Volume acceleration (20)
  {
    const ok = has(i.volume1h) && has(i.volume24h) && i.volume24h! > 0;
    let pts = 0;
    let detail = "Volume data unavailable";
    if (ok) {
      const baseline = Math.max(1, (i.volume24h! - i.volume1h!) / 23);
      const ratio = i.volume1h! / baseline;
      const confidence = clamp(i.volume1h! / 10000, 0, 1); // $10k in the last hour for full credit
      pts = 20 * accel(ratio, 6) * confidence;
      detail = `$${Math.round(i.volume1h!).toLocaleString()} in last 1h vs $${Math.round(baseline).toLocaleString()}/h baseline (×${ratio.toFixed(1)})`;
      if (has(i.liquidityUsd) && i.liquidityUsd! > 0 && i.volume24h! / i.liquidityUsd! > 50) {
        pts *= 0.4;
        flags.push(`24h volume is ${Math.round(i.volume24h! / i.liquidityUsd!)}× liquidity: possible wash trading, volume weight reduced`);
      }
    }
    components.push({ key: "volumeAccel", label: "Volume acceleration", points: pts, maxPoints: 20, hasData: ok, detail });
  }

  // 5. Liquidity growth (10)
  {
    const ok = has(i.liquidityChangePct6h);
    const pts = ok ? 10 * clamp(i.liquidityChangePct6h! / 100, 0, 1) : 0;
    components.push({
      key: "liquidityGrowth",
      label: "Liquidity growth (6h)",
      points: pts,
      maxPoints: 10,
      hasData: ok,
      detail: ok ? `Liquidity ${i.liquidityChangePct6h! >= 0 ? "+" : ""}${i.liquidityChangePct6h!.toFixed(1)}% over ~6h` : "Not enough liquidity history yet",
    });
  }

  // 6. Holder growth (10)
  {
    const ok = has(i.holderGrowthPct24h);
    const pts = ok ? 10 * clamp(i.holderGrowthPct24h! / 50, 0, 1) : 0;
    components.push({
      key: "holderGrowth",
      label: "Holder growth (24h)",
      points: pts,
      maxPoints: 10,
      hasData: ok,
      detail: ok ? `Holders ${i.holderGrowthPct24h! >= 0 ? "+" : ""}${i.holderGrowthPct24h!.toFixed(1)}% in 24h` : "Holder history unavailable",
    });
  }

  // 7. Price movement (10, capped, deliberately low weight)
  {
    const ok = has(i.priceChange1h);
    const pts = ok ? 10 * clamp(i.priceChange1h! / 50, 0, 1) : 0;
    components.push({
      key: "priceMove",
      label: "Price movement (1h, capped)",
      points: pts,
      maxPoints: 10,
      hasData: ok,
      detail: ok ? `${i.priceChange1h! >= 0 ? "+" : ""}${i.priceChange1h!.toFixed(1)}% in 1h (full credit at +50%)` : "No price data",
    });
  }

  let score = components.reduce((s, c) => s + c.points, 0);

  if (has(i.liquidityUsd) && i.liquidityUsd! < 5000) {
    score *= 0.5;
    flags.push("Liquidity below $5k: score halved (thin markets are easy to move)");
  }
  if (!components.some((c) => c.key === "mentionAccel" && c.hasData)) {
    flags.push("No social data: score reflects market activity only");
  }

  const totalMax = components.reduce((s, c) => s + c.maxPoints, 0);
  const coverage = components.filter((c) => c.hasData).reduce((s, c) => s + c.maxPoints, 0) / totalMax;
  for (const c of components) c.points = Math.round(c.points * 10) / 10;

  return { score: Math.round(clamp(score, 0, 100) * 10) / 10, coverage: Math.round(coverage * 100) / 100, components, flags };
}
