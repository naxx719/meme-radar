"use client";
import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, ChevronDown, Flame } from "lucide-react";
import { useApi, qs } from "@/lib/api";
import type { Token, TrendComponent } from "@/lib/types";
import { fmtNum, fmtPrice, fmtUsd, fmtTimeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/shell/PageHeader";
import { ChainFilter, useQueryState } from "@/components/common";
import { Change, RiskBadge, Sparkline, TokenIdentity, tokenHref } from "@/components/token/bits";
import { ScoreBar } from "@/components/charts/Bars";
import { WatchButton } from "@/components/token/WatchButton";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/states";
import { useLiveToken, useWatchTokens } from "@/components/shell/LiveProvider";

interface Trend {
  components: TrendComponent[];
  flags: string[];
  coverage: number;
  mentions1h: number;
  mentions24h: number;
  uniqueAuthors1h: number;
  uniqueSources24h: number;
  at: string;
}
type Item = Token & { trendHistory: number[]; trend: Trend | null };

export function View() {
  const [chain, setChain] = useQueryState("chain");
  const { data, error, isLoading, mutate } = useApi<{ socialSourcesActive: number; items: Item[] }>(`/api/trending-early${qs({ chain })}`);
  useWatchTokens((data?.items ?? []).map((t) => t.id));
  return (
    <div>
      <PageHeader
        title="Trending Early"
        description="Tokens gaining attention before the crowd, ranked by a transparent 0–100 score. Price movement contributes at most 10 points; the rest comes from mention acceleration, unique authors, source diversity, volume acceleration, liquidity growth and holder growth. Spam-like mentions are discounted. The score measures attention, not quality or safety."
        actions={<ChainFilter value={chain} onChange={setChain} />}
      />
      <Methodology />
      {data && data.socialSourcesActive === 0 && (
        <div className="mb-3 flex items-start gap-2 rounded-md border border-warn/40 bg-warn/10 px-3 py-2 text-xs text-warn">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          No social source has collected data yet, so the social components (up to 50 of 100 points) are unavailable and scores reflect on-chain/market activity only. Configure X, Reddit, YouTube, Telegram or Discord keys to enable social signals.
        </div>
      )}
      <div className="panel overflow-hidden">
        {error && !data ? (
          <ErrorState error={error} retry={() => mutate()} />
        ) : isLoading && !data ? (
          <TableSkeleton rows={10} />
        ) : !data?.items.length ? (
          <EmptyState icon={Flame} title="No trend scores yet" description="Scores are computed every few minutes for tokens with fresh market data. They need at least a couple of snapshots to measure acceleration." />
        ) : (
          <ul className="divide-y">
            {data.items.map((t, i) => (
              <Row key={t.id} token={t} rank={i + 1} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Row({ token, rank }: { token: Item; rank: number }) {
  const t = useLiveToken(token);
  const [open, setOpen] = useState(rank <= 3);
  const tr = token.trend;
  const hasSocial = !!tr?.components.find((c) => c.key === "mentionAccel")?.hasData;
  return (
    <li>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5 hover:bg-panel-2/60">
        <span className="w-5 text-right font-mono text-xs text-muted-foreground">{rank}</span>
        <Link href={tokenHref(t)} className="min-w-[180px] flex-1">
          <TokenIdentity t={t} />
        </Link>
        <div className="flex w-36 items-center gap-2">
          <span className="num w-10 text-right text-lg font-semibold text-primary">{t.trendScore?.toFixed(0)}</span>
          <Sparkline data={token.trendHistory} width={70} height={22} />
        </div>
        <div className="hidden w-28 text-right text-xs md:block">
          <div className="num">{fmtPrice(t.priceUsd)}</div>
          <Change v={t.priceChange1h} className="text-[11px]" />
        </div>
        <div className="hidden w-28 text-right text-xs lg:block">
          <div className="num">{fmtUsd(t.volume24h, { compact: true })}</div>
          <div className="text-[11px] text-muted-foreground">liq {fmtUsd(t.liquidityUsd, { compact: true })}</div>
        </div>
        <div className="hidden w-28 text-right text-xs xl:block">
          {hasSocial ? (
            <>
              <div className="num">{fmtNum(tr?.mentions1h)} <span className="text-muted-foreground">mentions/1h</span></div>
              <div className="text-[11px] text-muted-foreground">{fmtNum(tr?.uniqueAuthors1h)} authors · {fmtNum(tr?.uniqueSources24h)} platforms</div>
            </>
          ) : (
            <div className="text-[11px] text-muted-foreground">no social data</div>
          )}
        </div>
        <RiskBadge level={t.riskLevel} compact />
        <WatchButton tokenId={t.id} />
        <button onClick={() => setOpen((o) => !o)} className="rounded p-1 text-muted-foreground hover:bg-accent" aria-label="Toggle score breakdown">
          <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
        </button>
      </div>
      {open && tr && (
        <div className="grid gap-x-6 gap-y-2 bg-panel-2/40 px-3 pb-3 pl-12 pt-1 md:grid-cols-2 xl:grid-cols-4">
          {tr.components.map((c) => (
            <div key={c.key} className={cn("text-[11px]", !c.hasData && "opacity-50")}>
              <div className="flex justify-between">
                <span>{c.label}</span>
                <span className="num">
                  {c.points}/{c.maxPoints}
                </span>
              </div>
              <ScoreBar value={c.points} max={c.maxPoints} className="my-1" />
              <div className="text-muted-foreground">{c.hasData ? c.detail : "No data, scored 0"}</div>
            </div>
          ))}
          <div className="col-span-full flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            <span>Data coverage {Math.round(tr.coverage * 100)}%</span>
            <span>· computed {fmtTimeAgo(tr.at)}</span>
            {tr.flags.map((f) => (
              <span key={f} className="inline-flex items-center gap-1 rounded border border-warn/40 bg-warn/10 px-1.5 py-0.5 text-warn">
                <AlertTriangle className="h-3 w-3" /> {f}
              </span>
            ))}
          </div>
        </div>
      )}
    </li>
  );
}

function Methodology() {
  const rows = [
    ["Mention acceleration", 25, "Genuine mentions in the last hour vs. the hourly average of the previous 23h; full credit needs ~5 genuine mentions"],
    ["Unique-author growth", 15, "Distinct authors in the last hour vs. baseline, so one account posting 50 times counts once"],
    ["Source diversity", 10, "Mentions across X, Reddit, Telegram, YouTube, Discord and news"],
    ["Volume acceleration", 20, "1h volume vs. the previous 23h hourly average; full credit needs ~$10k in the hour"],
    ["Liquidity growth", 10, "Change in pool liquidity over ~6h (full credit at +100%)"],
    ["Holder growth", 10, "Change in holder count over 24h where a provider reports it (full credit at +50%)"],
    ["Price movement", 10, "1h change, capped at +50%; falling prices score 0"],
  ] as const;
  return (
    <details className="panel mb-4 px-3 py-2 text-xs">
      <summary className="cursor-pointer select-none text-muted-foreground hover:text-foreground">How the score works</summary>
      <p className="mt-2 text-muted-foreground">Missing data scores zero; it is never estimated. Each row below shows which inputs were available.</p>
      <table className="mt-2 w-full max-w-3xl">
        <tbody>
          {rows.map(([l, p, d]) => (
            <tr key={l} className="border-t border-border/60">
              <td className="py-1 pr-3 font-medium">{l}</td>
              <td className="num py-1 pr-3 text-primary">{p}</td>
              <td className="py-1 text-muted-foreground">{d}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-muted-foreground">Penalties: liquidity under $5k halves the score; 24h volume above 50× liquidity is flagged as possible wash trading and volume points are cut by 60%; when more than 30% of mentions are filtered as spam or duplicates, social points are reduced proportionally.</p>
    </details>
  );
}
