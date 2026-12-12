"use client";
import Link from "next/link";
import { useLiveToken, useWatchTokens } from "@/components/shell/LiveProvider";
import type { Token } from "@/lib/types";
import { Change, ChainBadge, Price, RiskBadge, TokenLogo, tokenHref, MockBadge } from "./bits";

/** Dense ranked list for dashboard panels. `metric` renders the right-hand value. */
export function CompactList({ tokens, metric, empty }: { tokens: Token[]; metric: (t: Token) => React.ReactNode; empty?: React.ReactNode }) {
  useWatchTokens(tokens.map((t) => t.id));
  if (!tokens.length) return <div className="px-4 py-8 text-center text-xs text-muted-foreground">{empty ?? "Nothing here yet."}</div>;
  return (
    <ol className="divide-y divide-border/60">
      {tokens.map((t, i) => (
        <Item key={t.id} t={t} i={i} metric={metric} />
      ))}
    </ol>
  );
}

function Item({ t: token, i, metric }: { t: Token; i: number; metric: (t: Token) => React.ReactNode }) {
  const t = useLiveToken(token);
  return (
    <li>
      <Link href={tokenHref(t)} className="flex items-center gap-2 px-3 py-1.5 transition-colors hover:bg-panel-2">
        <span className="w-4 text-right font-mono text-[10px] text-muted-foreground">{i + 1}</span>
        <TokenLogo src={t.logoUrl} symbol={t.symbol} size={22} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[12.5px] font-semibold">{t.symbol}</span>
            <ChainBadge chainId={t.chainId} />
            {t.isMock && <MockBadge />}
          </div>
          <div className="flex items-center gap-1.5 text-[11px]">
            <Price v={t.priceUsd} className="px-0 text-muted-foreground" />
            <Change v={t.priceChange24h} />
          </div>
        </div>
        <div className="text-right text-[12px]">{metric(t)}</div>
        <RiskBadge level={t.riskLevel} compact className="hidden sm:inline-flex" />
      </Link>
    </li>
  );
}
