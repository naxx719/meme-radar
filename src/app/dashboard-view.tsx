"use client";
import Link from "next/link";
import { Droplets, Flame, Megaphone, MessagesSquare, Rocket, ShieldAlert, Sparkles, Target, TrendingDown, TrendingUp, BarChart3 } from "lucide-react";
import { useApi, qs } from "@/lib/api";
import type { SourceStatus, Token } from "@/lib/types";
import { fmtNum, fmtPct, fmtTimeAgo, fmtUsd } from "@/lib/format";
import { PageHeader } from "@/components/shell/PageHeader";
import { ChainFilter, Panel, Stat, useQueryState } from "@/components/common";
import { CompactList } from "@/components/token/CompactList";
import { TokenCard } from "@/components/token/TokenCard";
import { Age, Change } from "@/components/token/bits";
import { CardGridSkeleton, ErrorState, NoDataYet, SourcePill, TableSkeleton } from "@/components/states";

type S = Record<"trending" | "justDiscovered" | "recentlyCreated" | "gainers" | "losers" | "volume" | "liquidity" | "highRisk" | "mostDiscussed" | "attention" | "milestones", Token[]>;
interface Dash {
  generatedAt: string;
  stats: { tracked: number; discovered24h: number; highRisk: number; lastDiscoveryAt: string | null };
  sources: SourceStatus[];
  sections: S;
}

export function DashboardView() {
  const [chain, setChain] = useQueryState("chain");
  const { data, error, isLoading, mutate } = useApi<Dash>(`/api/dashboard${qs({ chain })}`, { refreshInterval: 20000 });
  const s = data?.sections;
  const empty = data && data.stats.tracked === 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dashboard"
        description="Market activity, early discoveries and social attention across tracked memecoins. Updated continuously by background jobs; every figure links back to its source."
        actions={<ChainFilter value={chain} onChange={setChain} />}
      />
      {error && !data ? (
        <div className="panel">
          <ErrorState error={error} retry={() => mutate()} />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Tracked tokens" value={data ? fmtNum(data.stats.tracked) : "…"} />
            <Stat label="Discovered (24h)" value={data ? fmtNum(data.stats.discovered24h) : "…"} sub={data ? `Last discovery ${fmtTimeAgo(data.stats.lastDiscoveryAt)}` : undefined} />
            <Stat label="High detected risk" value={data ? fmtNum(data.stats.highRisk) : "…"} sub="active tokens" />
            <Stat label="Data as of" value={data ? fmtTimeAgo(data.generatedAt) : "…"} sub="auto-refresh 20s" />
          </div>
          {data && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] text-muted-foreground">Sources:</span>
              {data.sources.map((src) => (
                <SourcePill key={src.id} s={src} />
              ))}
              {!data.sources.length && <span className="text-[11px] text-muted-foreground">no source has run yet</span>}
            </div>
          )}

          {empty ? (
            <div className="panel">
              <NoDataYet />
            </div>
          ) : (
            <>
              <Panel
                title="Trending now"
                icon={Flame}
                info="Ranked by the transparent Trend Score (social acceleration, volume acceleration, liquidity and holder growth; price contributes at most 10 of 100 points). It measures attention, not quality."
                right={
                  <Link href="/trending-early" className="text-[11px] text-primary hover:underline">
                    Score breakdown →
                  </Link>
                }
                bodyClassName="p-3"
              >
                {isLoading && !s ? <CardGridSkeleton n={3} /> : s?.trending.length ? (
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                    {s.trending.slice(0, 8).map((t) => (
                      <TokenCard key={t.id} token={t} />
                    ))}
                  </div>
                ) : (
                  <div className="py-6 text-center text-xs text-muted-foreground">No token currently has a trend score. Scores need fresh market data and at least a few hours of history.</div>
                )}
              </Panel>

              <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                <ListPanel title="Just discovered" icon={Rocket} loading={!s} tokens={s?.justDiscovered} info="First seen by our discovery jobs in the last 24h, newest first." metric={(t) => <Age from={t.discoveredAt} className="text-muted-foreground" />} href="/new-launches?sort=discovered" />
                <ListPanel title="Recently created" icon={Sparkles} loading={!s} tokens={s?.recentlyCreated} info="Pool or token created in the last 24h, per DEX data." metric={(t) => <Age from={t.launchedAt} className="text-muted-foreground" />} href="/new-launches" />
                <ListPanel title="Unusual attention" icon={Megaphone} loading={!s} tokens={s?.attention} info="Mentions in the last hour vs. the hourly average of the previous 23h, after spam filtering. Needs at least 3 genuine mentions in the last hour." metric={(t) => <span className="num text-warn">{String(t.attentionRatio)}×</span>} href="/social" empty="No unusual social spikes detected (or no social source is configured)." />
                <ListPanel title="Top gainers (24h)" icon={TrendingUp} loading={!s} tokens={s?.gainers} info="Only tokens with ≥$10k liquidity and ≥$10k 24h volume, to reduce noise from illiquid pools." metric={(t) => <Change v={t.priceChange24h} />} />
                <ListPanel title="Top losers (24h)" icon={TrendingDown} loading={!s} tokens={s?.losers} info="Same liquidity and volume floor as gainers." metric={(t) => <Change v={t.priceChange24h} />} />
                <ListPanel title="Most discussed (24h)" icon={MessagesSquare} loading={!s} tokens={s?.mostDiscussed} info="Genuine (non-spam, non-duplicate) mentions matched by contract address or unambiguous cashtag." metric={(t) => <span className="num">{fmtNum(t.mentions24h as number)}<span className="text-[10px] text-muted-foreground"> / {String(t.uniqueAuthors24h)} authors</span></span>} href="/social" empty="No social mentions collected yet. Configure X, Reddit, YouTube, Telegram or Discord in .env." />
                <ListPanel title="Highest volume (24h)" icon={BarChart3} loading={!s} tokens={s?.volume} metric={(t) => <span className="num">{fmtUsd(t.volume24h, { compact: true })}</span>} href="/explorer?sort=volume24h" />
                <ListPanel title="Deepest liquidity" icon={Droplets} loading={!s} tokens={s?.liquidity} metric={(t) => <span className="num">{fmtUsd(t.liquidityUsd, { compact: true })}</span>} href="/explorer?sort=liquidityUsd" />
                <ListPanel title="Approaching market-cap milestones" icon={Target} loading={!s} tokens={s?.milestones} info="Within 15% below a round market-cap level ($100k, $1M, $10M…). A milestone is a number, not a signal." metric={(t) => <span className="num text-[11px]">{fmtPct(t.pctToMilestone as number)} to {fmtUsd(t.nextMilestone as number, { compact: true })}</span>} />
                <ListPanel title="Active with high detected risk" icon={ShieldAlert} loading={!s} tokens={s?.highRisk} info="Tokens still trading actively whose risk engine result is High. Open a token to read each warning and its source." metric={(t) => <span className="num text-[11px] text-down">score {t.riskScore ?? "—"}</span>} href="/risk?level=HIGH" empty="No actively traded token currently has a High risk label." />
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

function ListPanel({ title, icon, tokens, metric, info, href, loading, empty }: { title: string; icon: React.ElementType; tokens?: Token[]; metric: (t: Token) => React.ReactNode; info?: string; href?: string; loading?: boolean; empty?: string }) {
  return (
    <Panel
      title={title}
      icon={icon}
      info={info}
      right={
        href && (
          <Link href={href} className="text-[11px] text-muted-foreground hover:text-foreground">
            View all
          </Link>
        )
      }
    >
      {loading ? <TableSkeleton rows={6} /> : <CompactList tokens={tokens ?? []} metric={metric} empty={empty} />}
    </Panel>
  );
}

