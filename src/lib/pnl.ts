/** Hypothetical P&L for watchlist entries. Pure, used on client and server. */
export interface PnlInput {
  buyPrice?: number | null;
  amount?: number | null;
  currentPrice?: number | null;
}
export interface PnlResult {
  costBasis: number | null;
  currentValue: number | null;
  pnlUsd: number | null;
  pnlPct: number | null;
}

export function computePnl({ buyPrice, amount, currentPrice }: PnlInput): PnlResult {
  const valid = (n: number | null | undefined): n is number => typeof n === "number" && Number.isFinite(n);
  if (!valid(buyPrice) || buyPrice <= 0 || !valid(currentPrice)) {
    return { costBasis: null, currentValue: null, pnlUsd: null, pnlPct: null };
  }
  const pnlPct = ((currentPrice - buyPrice) / buyPrice) * 100;
  if (!valid(amount) || amount <= 0) return { costBasis: null, currentValue: null, pnlUsd: null, pnlPct };
  const costBasis = buyPrice * amount;
  const currentValue = currentPrice * amount;
  return { costBasis, currentValue, pnlUsd: currentValue - costBasis, pnlPct };
}

export function sumPortfolio(rows: PnlResult[]): PnlResult {
  const withValue = rows.filter((r) => r.costBasis !== null && r.currentValue !== null);
  if (!withValue.length) return { costBasis: null, currentValue: null, pnlUsd: null, pnlPct: null };
  const costBasis = withValue.reduce((s, r) => s + (r.costBasis ?? 0), 0);
  const currentValue = withValue.reduce((s, r) => s + (r.currentValue ?? 0), 0);
  return { costBasis, currentValue, pnlUsd: currentValue - costBasis, pnlPct: costBasis > 0 ? ((currentValue - costBasis) / costBasis) * 100 : null };
}
