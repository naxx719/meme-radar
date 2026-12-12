"use client";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { useLiveToken } from "@/components/shell/LiveProvider";
import { fmtNum, fmtPct, fmtUsd } from "@/lib/format";
import type { Token } from "@/lib/types";
import { Age, BuySellBar, Change, ContractBadges, NA, Price, RiskBadge, SocialLinks, Sparkline, TokenIdentity, TrendBadge, tokenHref } from "./bits";
import { WatchButton } from "./WatchButton";

const PERF: { k: keyof Token; label: string; why: string }[] = [
  { k: "priceChange5m", label: "5m", why: "No 5-minute change reported (no recent trades, or market data is older than 20 minutes)." },
  { k: "priceChange15m", label: "15m", why: "No price point from ~15 minutes ago yet, and GeckoTerminal did not report one for this pool." },
  { k: "priceChange1h", label: "1h", why: "No 1-hour change reported by the DEX data provider." },
  { k: "priceChange24h", label: "24h", why: "No 24-hour change reported by the DEX data provider." },
  { k: "priceChange7d", label: "7d", why: "Only shown when verified: from CoinGecko, or from at least 7 days of our own price history." },
];

/**
 * Coin card: live price, multi-window performance, market structure, buy/sell activity,
 * holders, contract checks and links. Every missing value is shown as "n/a" with the reason.
 */
export function TokenCard({ token, extra }: { token: Token; extra?: React.ReactNode }) {
  const t = useLiveToken(token);
  const router = useRouter();
  const flags = t.riskFlags ?? [];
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

      <div className="mt-3 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <Price v={t.priceUsd} className="text-lg font-semibold" />
          <div className="text-[10px] text-muted-foreground">
            {t.priceUsd === null ? "price unavailable" : <>Age <Age from={t.launchedAt ?? t.discoveredAt} className="text-foreground" /></>}
          </div>
        </div>
        <Sparkline data={t.sparkline} width={112} height={36} />
      </div>

      <div className="mt-2 grid grid-cols-5 gap-1 rounded-md bg-background/40 p-1.5 text-center text-[11px]">
        {PERF.map((p) => {
          const v = t[p.k] as number | null;
          return (
            <div key={p.label} className="min-w-0">
              <div className="text-[9px] uppercase tracking-wide text-muted-foreground">{p.label}</div>
              {v === null || v === undefined ? <NA why={p.why} /> : <Change v={v} />}
            </div>
          );
        })}
      </div>

      <dl className="mt-2.5 grid grid-cols-3 gap-x-3 gap-y-2 text-[11px]">
        <Stat k="MCap" v={t.marketCap ?? t.fdv} fmt={(v) => fmtUsd(v)} why="No market cap or FDV reported." sub={t.marketCap === null && t.fdv !== null ? "FDV" : undefined} />
        <Stat k="Liquidity" v={t.liquidityUsd} fmt={(v) => fmtUsd(v)} why="No pool liquidity reported." />
        <Stat k="Vol 24h" v={t.volume24h} fmt={(v) => fmtUsd(v)} why="No 24h volume reported." />
        <Stat
          k="Vol 1h vs avg"
          v={t.volumeAccel}
          fmt={(v) => `${v}×`}
          why="Needs both 1h and 24h volume with trading before the last hour."
          tone={t.volumeAccel !== null && t.volumeAccel >= 3 ? "text-warn" : undefined}
          title="Last hour's volume divided by the average hour of the previous 23 hours."
        />
        <Stat k="Holders" v={t.holders} fmt={(v) => fmtNum(v)} why="Holder count is only available for some tokens (GeckoTerminal / Birdeye)." />
        <Stat
          k="Top 10 hold"
          v={t.top10HolderPct}
          fmt={(v) => fmtPct(v, 0).replace("+", "")}
          why="No provider reported holder concentration for this token."
          tone={t.top10HolderPct !== null && t.top10HolderPct > 50 ? "text-down" : t.top10HolderPct !== null && t.top10HolderPct > 30 ? "text-warn" : undefined}
          title="Share of supply held by the 10 largest holders (provider definition; LP/burn addresses excluded where tagged)."
        />
      </dl>

      <BuySellBar t={t} className="mt-2.5" />

      {flags.length > 0 && (
        <div className="mt-2 flex items-start gap-1.5 rounded border border-down/20 bg-down/5 px-2 py-1 text-[10.5px] text-down" title={flags.join(" · ")}>
          <AlertTriangle className="mt-px h-3 w-3 shrink-0" />
          <span className="line-clamp-2">
            {flags[0]}
            {flags.length > 1 && <span className="text-down/70"> +{flags.length - 1} more</span>}
          </span>
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between gap-2 border-t pt-2">
        <div className="flex min-w-0 items-center gap-2">
          <SocialLinks websites={t.websites} socials={t.socials} />
          <ContractBadges t={t} />
        </div>
        <RiskBadge level={t.riskLevel} compact />
      </div>
      {extra && <div className="mt-2 border-t pt-2 text-[11px]">{extra}</div>}
    </div>
  );
}

function Stat({ k, v, fmt, why, sub, tone, title }: { k: string; v: number | null | undefined; fmt: (v: number) => string; why: string; sub?: string; tone?: string; title?: string }) {
  return (
    <div className="min-w-0" title={title}>
      <dt className="truncate text-muted-foreground">
        {k}
        {sub && <span className="ml-1 text-[9px]">({sub})</span>}
      </dt>
      <dd className={`num truncate ${tone ?? "text-foreground"}`}>{v === null || v === undefined ? <NA why={why} /> : fmt(v)}</dd>
    </div>
  );
}
