"use client";
import Link from "next/link";
import { Bot, Droplets, Flame, FlaskConical, Megaphone, MessagesSquare, Rocket, ShieldAlert, Siren, Sparkles, Target, TrendingDown, TrendingUp, BarChart3 } from "lucide-react";
import { useApi, qs } from "@/lib/api";
import type { SourceStatus, Token } from "@/lib/types";
import { fmtNum, fmtPct, fmtTimeAgo, fmtUsd } from "@/lib/format";
import { PageHeader } from "@/components/shell/PageHeader";
import { ChainFilter, Panel, Stat, useQueryState } from "@/components/common";
import { CompactList } from "@/components/token/CompactList";
import { TokenCard } from "@/components/token/TokenCard";
import { Age, Change, ChainBadge, TokenLogo, tokenHref } from "@/components/token/bits";
import { CardGridSkeleton, ErrorState, NoDataYet, SourcePill, TableSkeleton } from "@/components/states";

type S = Record<"trending" | "justDiscovered" | "recentlyCreated" | "gainers" | "losers" | "volume" | "liquidity" | "highRisk" | "mostDiscussed" | "attention" | "milestones", Token[]>;
interface TokenRef { id: string; symbol: string; name: string; chainId: string; address: string; logoUrl: string | null }
interface Dash {
  generatedAt: string;
  overview: { activeTokens: number; volume24h: number | null; volume1h: number | null; liquidity: number | null; gainers24h: number; losers24h: number; byChain: { chainId: string; tokens: number; avgChange24h: number | null }[] };
  aiFeed: { id: string; createdAt: string; provider: string; model: string | null; headline: string | null; warning: string | null; token: TokenRef & { riskLevel: string | null } }[];
  riskAlerts: { id: string; createdAt: string; score: number; factors: { title: string; source: string }[]; token: TokenRef & { liquidityUsd: number | null } }[];
  paper: { equity: number; startingBalance: number; openPositions: number; lastDecision: { ts: string; action: string; summary: string; strategy: { name: string } } | null } | null;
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
          <MarketOverview data={data} />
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

              <div className="grid gap-4 lg:grid-cols-3">
                <AiFeed data={data} />
                <RiskFeed data={data} />
                <PaperSummary data={data} />
              </div>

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

function MarketOverview({ data }: { data?: Dash }) {
  const o = data?.overview;
  const total = o ? o.gainers24h + o.losers24h : 0;
  const upPct = total ? (o!.gainers24h / total) * 100 : 50;
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <Stat label="Active tokens" value={o ? fmtNum(o.activeTokens) : "…"} sub={data ? `${fmtNum(data.stats.tracked)} tracked` : undefined} />
      <Stat label="Volume 24h (tracked)" value={o ? fmtUsd(o.volume24h, { compact: true }) : "…"} sub={o ? `${fmtUsd(o.volume1h, { compact: true })} in the last hour` : undefined} />
      <Stat label="Liquidity (tracked)" value={o ? fmtUsd(o.liquidity, { compact: true }) : "…"} />
      <div className="panel px-3 py-2.5">
        <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Market breadth 24h</div>
        {o && total ? (
          <>
            <div className="num mt-0.5 text-lg font-semibold">
              <span className="text-up">{o.gainers24h}</span> <span className="text-muted-foreground">/</span> <span className="text-down">{o.losers24h}</span>
            </div>
            <div className="mt-1 flex h-1.5 overflow-hidden rounded-full bg-down/50">
              <div className="h-full bg-up" style={{ width: `${upPct}%` }} />
            </div>
          </>
        ) : (
          <div className="mt-0.5 text-sm text-muted-foreground">{o ? "n/a" : "…"}</div>
        )}
        <div className="mt-1 text-[10px] text-muted-foreground">gainers / losers with ≥$10k liquidity &amp; volume</div>
      </div>
      <Stat label="Discovered (24h)" value={data ? fmtNum(data.stats.discovered24h) : "…"} sub={data ? `last ${fmtTimeAgo(data.stats.lastDiscoveryAt)}` : undefined} />
      <Stat label="Data as of" value={data ? fmtTimeAgo(data.generatedAt) : "…"} sub={data ? `${data.stats.highRisk} high-risk active · auto-refresh 20s` : undefined} />
    </div>
  );
}

function FeedToken({ t }: { t: TokenRef }) {
  return (
    <Link href={tokenHref(t)} className="inline-flex items-center gap-1.5 hover:text-primary">
      <TokenLogo src={t.logoUrl} symbol={t.symbol} size={18} />
      <span className="font-medium">${t.symbol}</span>
      <ChainBadge chainId={t.chainId} />
    </Link>
  );
}

function AiFeed({ data }: { data?: Dash }) {
  return (
    <Panel title="AI research feed" icon={Bot} info="Latest token briefings. Written by Claude when an API key is configured, otherwise a labelled rule-based summary of the same facts. Briefings never predict prices.">
      {!data ? <TableSkeleton rows={5} /> : data.aiFeed.length ? (
        <ul className="divide-y divide-border/60">
          {data.aiFeed.map((a) => (
            <li key={a.id} className="px-3 py-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <FeedToken t={a.token} />
                <span className="text-muted-foreground">{a.provider === "rules" ? "rule-based" : "AI"} · {fmtTimeAgo(a.createdAt)}</span>
              </div>
              {a.headline && <p className="mt-1 line-clamp-2 text-xs">{a.headline}</p>}
              {a.warning && <p className="mt-0.5 line-clamp-1 text-[11px] text-warn">⚠ {a.warning}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <div className="px-3 py-8 text-center text-xs text-muted-foreground">No briefings yet. They are generated by the background analysis job for active tokens.</div>
      )}
    </Panel>
  );
}

function RiskFeed({ data }: { data?: Dash }) {
  return (
    <Panel title="Risk alerts (24h)" icon={Siren} info="Tokens whose risk label changed to High in the last 24 hours, with the most severe warnings and the provider that reported them." right={<Link href="/risk?level=HIGH" className="text-[11px] text-muted-foreground hover:text-foreground">Risk scanner</Link>}>
      {!data ? <TableSkeleton rows={5} /> : data.riskAlerts.length ? (
        <ul className="divide-y divide-border/60">
          {data.riskAlerts.map((r) => (
            <li key={r.id} className="px-3 py-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <FeedToken t={r.token} />
                <span className="text-muted-foreground">score {r.score} · {fmtTimeAgo(r.createdAt)}</span>
              </div>
              {r.factors.map((f) => (
                <p key={f.title} className="mt-0.5 text-[11.5px] text-down">
                  {f.title} <span className="text-[10px] text-muted-foreground">({f.source})</span>
                </p>
              ))}
            </li>
          ))}
        </ul>
      ) : (
        <div className="px-3 py-8 text-center text-xs text-muted-foreground">No token moved to a High risk label in the last 24 hours.</div>
      )}
    </Panel>
  );
}

function PaperSummary({ data }: { data?: Dash }) {
  const p = data?.paper;
  return (
    <Panel title="Paper trading agent" icon={FlaskConical} info="Simulated strategies with virtual money. No wallet, no real trades." right={<Link href="/paper" className="text-[11px] text-muted-foreground hover:text-foreground">Open</Link>}>
      {!data ? <TableSkeleton rows={4} /> : p ? (
        <div className="space-y-3 p-3">
          <div>
            <div className="text-[11px] text-muted-foreground">Virtual balance (all strategies)</div>
            <div className="flex items-baseline gap-2">
              <span className="num text-xl font-semibold">{fmtUsd(p.equity, { compact: false })}</span>
              <Change v={((p.equity - p.startingBalance) / p.startingBalance) * 100} />
            </div>
            <div className="text-[11px] text-muted-foreground">{p.openPositions} open simulated positions</div>
          </div>
          {p.lastDecision ? (
            <div className="rounded border bg-background/40 p-2 text-[11.5px]">
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Last decision · {p.lastDecision.strategy.name} · {fmtTimeAgo(p.lastDecision.ts)}
              </div>
              <p className="mt-0.5 line-clamp-3">{p.lastDecision.summary}</p>
            </div>
          ) : (
            <p className="text-[11.5px] text-muted-foreground">No simulated trade yet: no candidate has passed every entry rule on fresh data.</p>
          )}
        </div>
      ) : (
        <div className="px-3 py-8 text-center text-xs text-muted-foreground">The agent has not run yet.</div>
      )}
    </Panel>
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

