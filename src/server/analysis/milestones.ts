/** Market-cap milestone helpers. */
export const MCAP_MILESTONES = [100_000, 250_000, 500_000, 1_000_000, 5_000_000, 10_000_000, 50_000_000, 100_000_000, 500_000_000, 1_000_000_000];

export function nextMilestone(mcap: number): { milestone: number; pctToGo: number } | null {
  if (!Number.isFinite(mcap) || mcap <= 0) return null;
  const m = MCAP_MILESTONES.find((x) => x > mcap);
  if (!m) return null;
  return { milestone: m, pctToGo: ((m - mcap) / mcap) * 100 };
}

/** True if the token is within `withinPct` of its next milestone. */
export function approachingMilestone(mcap: number | null | undefined, withinPct = 15) {
  if (mcap === null || mcap === undefined) return null;
  const n = nextMilestone(mcap);
  return n && n.pctToGo <= withinPct ? n : null;
}

/** Milestones crossed upward between two observations. */
export function crossedMilestones(prev: number | null | undefined, curr: number | null | undefined): number[] {
  if (!prev || !curr || curr <= prev) return [];
  return MCAP_MILESTONES.filter((m) => prev < m && curr >= m);
}

export function fmtMilestone(m: number): string {
  return m >= 1e9 ? `$${m / 1e9}B` : m >= 1e6 ? `$${m / 1e6}M` : `$${m / 1e3}K`;
}
