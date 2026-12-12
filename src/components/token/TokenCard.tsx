"use client";
import { useRouter } from "next/navigation";
import { useLiveToken } from "@/components/shell/LiveProvider";
import { fmtNum, fmtUsd } from "@/lib/format";
import type { Token } from "@/lib/types";
import { Age, Change, Price, RiskBadge, SocialLinks, Sparkline, TokenIdentity, TrendBadge, tokenHref } from "./bits";
import { WatchButton } from "./WatchButton";

/** Full token card: every field from the spec, missing values shown as "—". */
export function TokenCard({ token, extra }: { token: Token; extra?: React.ReactNode }) {
  const t = useLiveToken(token);
  const router = useRouter();
  return (
    <div
      role="link"
      tabIndex={0}
      onClick={() => router.push(tokenHref(t))}
      onKeyDown={(e) => e.key === "Enter" && router.push(tokenHref(t))}
      className="animate-fade-in cursor-pointer rounded-lg border bg-panel p-3 transition-colors hover:border-primary/40 hover:bg-panel-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
    >
      <div className="flex items-start justify-between gap-2">
        <TokenIdentity t={t} />
        <div className="flex shrink-0 items-center gap-1">
          <TrendBadge score={t.trendScore} />
          <WatchButton tokenId={t.id} />
        </div>
      </div>
      <div className="mt-3 flex items-end justify-between">
        <div>
          <Price v={t.priceUsd} className="text-lg font-semibold" />
          <div className="mt-0.5 flex gap-2 text-[11px]">
            <span className="text-muted-foreground">1h</span> <Change v={t.priceChange1h} />
            <span className="text-muted-foreground">24h</span> <Change v={t.priceChange24h} />
            <span className="text-muted-foreground">7d</span> <Change v={t.priceChange7d} />
          </div>
        </div>
        <Sparkline data={t.sparkline} width={96} height={32} />
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-x-3 gap-y-2 text-[11px]">
        <Stat k="MCap" v={fmtUsd(t.marketCap)} />
        <Stat k="FDV" v={fmtUsd(t.fdv)} />
        <Stat k="Liquidity" v={fmtUsd(t.liquidityUsd)} />
        <Stat k="Vol 24h" v={fmtUsd(t.volume24h)} />
        <Stat k="Holders" v={fmtNum(t.holders)} />
        <Stat k="Age" v={<Age from={t.launchedAt ?? t.discoveredAt} className="text-foreground" />} />
      </dl>
      <div className="mt-3 flex items-center justify-between border-t pt-2">
        <SocialLinks websites={t.websites} socials={t.socials} />
        <RiskBadge level={t.riskLevel} compact />
      </div>
      {extra && <div className="mt-2 border-t pt-2 text-[11px]">{extra}</div>}
    </div>
  );
}

function Stat({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="num truncate text-foreground">{v}</dd>
    </div>
  );
}
