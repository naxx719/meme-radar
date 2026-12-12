"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Activity, ArrowLeft, Bot, Clock, ExternalLink, Flame, History, Layers, Loader2, MessagesSquare, Newspaper, RefreshCw, Shield, ShieldAlert, Users } from "lucide-react";
import { toast } from "sonner";
import { useApi, send } from "@/lib/api";
import type { RiskLevel, Token, TrendComponent } from "@/lib/types";
import { getChain } from "@/lib/chains";
import { fmtDateTime, fmtNum, fmtPct, fmtPrice, fmtTimeAgo, fmtUsd } from "@/lib/format";
import { NEWS_CATEGORY_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { useLiveToken, useWatchTokens } from "@/components/shell/LiveProvider";
import { Panel, InfoTip } from "@/components/common";
import { Age, ChainBadge, Change, CopyAddress, MockBadge, Price, RiskBadge, SocialLinks, TokenLogo } from "@/components/token/bits";
import { WatchButton } from "@/components/token/WatchButton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/states";
import { HoldersSentimentPanel, MarketHistoryPanel } from "@/components/detail/MarketHistoryPanel";
import { ScoreBar, StackedBars } from "@/components/charts/Bars";
import { RiskPanel, type RiskData } from "@/components/detail/RiskPanel";
import { AiAnalysisPanel, type AnalysisData } from "@/components/detail/AiAnalysisPanel";
import { ChartPanel } from "@/components/detail/ChartPanel";
import { ResearchBrief } from "@/components/detail/ResearchBrief";
import { PostItem, type Post } from "@/components/feed/PostItem";

interface Detail {
  holderDistribution: { ts: string; source: string; holderCount: number | null; top10Pct: number | null; buckets: Record<string, number> } | null;
  sentiment7d: Record<string, number>;
  token: Token & { description: string | null; primaryPairAddress: string | null; dexId: string | null; buys1h: number | null; sells1h: number | null; volume6h: number | null; holdersCheckedAt: string | null; securityCheckedAt: string | null };
  stale: "fresh" | "stale" | "no_data";
  milestone: { milestone: number; pctToGo: number } | null;
  pairs: { id: string; pairAddress: string; dexId: string | null; quoteSymbol: string | null; url: string | null; liquidityUsd: number | null; volume24h: number | null; pairCreatedAt: string | null }[];
  discoveries: { id: string; source: string; discoveredAt: string }[];
  history: {
    price: { t: string; p: number }[];
    liquidity: { t: string; l: number }[];
    volume: { t: string; v: number }[];
    holders: { ts: string; holderCount: number | null; top10Pct: number | null; topHolderPct: number | null; source: string }[];
    trend: { ts: string; score: number }[];
    risk: { createdAt: string; level: RiskLevel; score: number }[];
    mentions: { h: string; genuine: number; filtered: number }[];
  };
  risk: RiskData | null;
  security: { provider: string; fetchedAt: string; ok: boolean; error: string | null }[];
  analysis: AnalysisData | null;
  ai: { enabled: boolean; reason?: string; model: string | null };
  trend: { score: number; coverage: number; components: TrendComponent[]; flags: string[]; ts: string } | null;
  posts: (Post & { genuine: boolean })[];
  news: { id: string; url: string; title: string; source: string; publishedAt: string; category: string; aiSummary: string | null; misleadingFlags: string[] }[];
}

export function View({ chain, address }: { chain: string; address: string }) {
  const base = `/api/tokens/${chain}/${encodeURIComponent(address)}`;
  const { data, error, isLoading, mutate } = useApi<Detail>(base, { refreshInterval: 30000 });

  if (error && !data)
    return (
      <div className="panel">
        <ErrorState error={error} retry={() => mutate()} />
        <div className="pb-6 text-center">
          <Link href={`/risk?address=${encodeURIComponent(address)}`} className="text-xs text-primary hover:underline">
            Look this address up in the Risk Scanner →
          </Link>
        </div>
      </div>
    );
  if (isLoading || !data)
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  return <Loaded d={data} base={base} refresh={() => mutate()} />;
}

function Loaded({ d, base, refresh }: { d: Detail; base: string; refresh: () => void }) {
  useWatchTokens([d.token.id]);
  const t = useLiveToken(d.token);
  const chainDef = getChain(t.chainId);
  const [busy, setBusy] = useState(false);
  const doRefresh = async () => {
    setBusy(true);
    try {
      const r = await send<{ marketSourceAvailable: boolean }>(`${base}/refresh`, "POST");
      toast.success(r.marketSourceAvailable ? "Refreshed market, security and risk data" : "Market provider unreachable; risk re-assessed from stored data");
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const buySell = t.buys24h != null && t.sells24h != null ? `${fmtNum(t.buys24h)} / ${fmtNum(t.sells24h)}` : "—";
  const mentionBars = useMemo(() => {
    const m = d.history.mentions;
    return { labels: m.map((x) => new Date(x.h).toLocaleString(undefined, { weekday: "short", hour: "2-digit" })), series: [{ label: "Genuine", color: "hsl(var(--primary))", values: m.map((x) => x.genuine) }, { label: "Filtered (spam/duplicate)", color: "hsl(var(--muted-foreground) / 0.4)", values: m.map((x) => x.filtered) }] };
  }, [d.history.mentions]);

  return (
    <div className="space-y-4">
      <Link href="/explorer" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Explorer
      </Link>

      {/* Header */}
      <section className="panel p-4">
        <div className="flex flex-wrap items-start gap-4">
          <TokenLogo src={t.logoUrl} symbol={t.symbol} size={52} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight">{t.name}</h1>
              <span className="font-mono text-sm text-muted-foreground">${t.symbol}</span>
              <ChainBadge chainId={t.chainId} />
              {t.isMock && <MockBadge />}
              <RiskBadge level={t.riskLevel} />
              {t.status !== "ACTIVE" && <Badge variant="warn">{t.status.toLowerCase()}</Badge>}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <CopyAddress address={t.address} chars={6} />
              {chainDef && (
                <a href={`${chainDef.explorerUrl}${t.address}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-foreground">
                  Explorer <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {d.token.primaryPairAddress && (
                <a href={`https://dexscreener.com/${chainDef?.dexscreenerId ?? t.chainId}/${d.token.primaryPairAddress}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-foreground">
                  DexScreener <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <SocialLinks websites={t.websites} socials={t.socials} />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <WatchButton tokenId={t.id} className="border p-2" />
            <Button size="sm" variant="outline" onClick={doRefresh} disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : <RefreshCw />} Refresh
            </Button>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-2">
          <div>
            <Price v={t.priceUsd} className="px-0 text-3xl font-semibold" />
            <div className="mt-1 flex gap-3 text-xs">
              <span className="text-muted-foreground">5m <Change v={t.priceChange5m} /></span>
              <span className="text-muted-foreground">15m <Change v={t.priceChange15m} /></span>
              <span className="text-muted-foreground">1h <Change v={t.priceChange1h} /></span>
              <span className="text-muted-foreground">6h <Change v={t.priceChange6h} /></span>
              <span className="text-muted-foreground">24h <Change v={t.priceChange24h} /></span>
              <span className="text-muted-foreground">7d <Change v={t.priceChange7d} /></span>
            </div>
          </div>
          <div className={cn("flex items-center gap-1.5 text-[11px]", d.stale === "fresh" ? "text-muted-foreground" : "text-warn")}>
            <Clock className="h-3.5 w-3.5" />
            {d.stale === "no_data" ? "No market data yet" : `Market data ${fmtTimeAgo(t.lastMarketUpdateAt)} via ${t.marketSource ?? "unknown"}${d.stale === "stale" ? " (stale)" : ""}`}
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-md border bg-border sm:grid-cols-4 xl:grid-cols-8">
          <Metric label="Market cap" value={fmtUsd(t.marketCap, { compact: true })} />
          <Metric label="FDV" value={fmtUsd(t.fdv, { compact: true })} />
          <Metric label="Liquidity" value={fmtUsd(t.liquidityUsd, { compact: true })} />
          <Metric label="Volume 24h" value={fmtUsd(t.volume24h, { compact: true })} sub={`1h ${fmtUsd(t.volume1h, { compact: true })}`} />
          <Metric label="Holders" value={fmtNum(t.holders)} sub={d.token.holdersCheckedAt ? `checked ${fmtTimeAgo(d.token.holdersCheckedAt)}` : "not reported"} />
          <Metric label="Buys / sells 24h" value={buySell} />
          <Metric label="Age" value={<Age from={t.launchedAt} />} sub={t.launchedAt ? fmtDateTime(t.launchedAt) : "launch time unknown"} />
          <Metric label="Since discovery" value={<Change v={t.sinceDiscoveryPct} />} sub={`found ${fmtTimeAgo(t.discoveredAt)}`} />
        </dl>
        {d.milestone && (
          <div className="mt-2 text-[11px] text-muted-foreground">
            Next market-cap milestone: {fmtUsd(d.milestone.milestone, { compact: true })} ({fmtPct(d.milestone.pctToGo).replace("+", "")} away)
          </div>
        )}
        {d.token.description && <p className="mt-3 max-w-4xl text-[12.5px] text-muted-foreground">{d.token.description}</p>}
      </section>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="Price" className="xl:col-span-2">
          <ChartPanel base={base} history={d.history.price} />
        </Panel>
        <Panel title="Risk assessment" icon={ShieldAlert} info="Rule-based engine combining market structure, liquidity history, contract security providers, holder concentration, social spam and impersonation checks.">
          <RiskPanel risk={d.risk} />
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="Liquidity & volume history" icon={Activity} className="xl:col-span-2" info="Recorded by MemeRadar from provider snapshots. Gaps mean no snapshot was taken (e.g. the token was not being refreshed).">
          <MarketHistoryPanel liquidity={d.history.liquidity} volume={d.history.volume} />
        </Panel>
        <Panel title="Holders & sentiment" icon={Users}>
          <HoldersSentimentPanel dist={d.holderDistribution} holders={t.holders} top10Pct={t.top10HolderPct} sentiment={d.sentiment7d} />
        </Panel>
      </div>

      <Panel title="Research brief" icon={Layers} info="Why this token is getting attention, what changed, and what could be wrong, from collected data. Each item is labelled as a fact (with its provider), an unverified claim (social posts, headlines) or an interpretation, with a timestamp.">
        <ResearchBrief endpoint={`${base}/research`} />
      </Panel>

      <Panel title="AI research summary" icon={Bot} info="Structured summary built only from the facts on this page. Each statement is tagged FACT, ESTIMATE or INTERPRETATION.">
        <AiAnalysisPanel analysis={d.analysis} ai={d.ai} endpoint={`${base}/analyze`} onDone={refresh} />
      </Panel>

      <Tabs defaultValue="social">
        <TabsList>
          <TabsTrigger value="social"><MessagesSquare className="mr-1 h-3.5 w-3.5" /> Social ({d.posts.length})</TabsTrigger>
          <TabsTrigger value="trend"><Flame className="mr-1 h-3.5 w-3.5" /> Trend score</TabsTrigger>
          <TabsTrigger value="news"><Newspaper className="mr-1 h-3.5 w-3.5" /> News ({d.news.length})</TabsTrigger>
          <TabsTrigger value="security"><Shield className="mr-1 h-3.5 w-3.5" /> Security & holders</TabsTrigger>
          <TabsTrigger value="markets"><Layers className="mr-1 h-3.5 w-3.5" /> Pools ({d.pairs.length})</TabsTrigger>
          <TabsTrigger value="history"><History className="mr-1 h-3.5 w-3.5" /> Discovery</TabsTrigger>
        </TabsList>

        <TabsContent value="social" className="panel mt-2">
          {d.history.mentions.length > 0 && (
            <div className="border-b p-3">
              <div className="mb-2 text-[11px] text-muted-foreground">Mentions per hour, last 72h</div>
              <StackedBars labels={mentionBars.labels} series={mentionBars.series} height={90} />
            </div>
          )}
          {d.posts.length ? <ul className="divide-y divide-border/60">{d.posts.map((p) => <PostItem key={p.id} p={p} />)}</ul> : <EmptyState title="No social mentions recorded" description="Mentions are matched by contract address or an unambiguous cashtag from configured platforms." />}
        </TabsContent>

        <TabsContent value="trend" className="panel mt-2 p-3">
          {d.trend ? (
            <div className="space-y-3">
              <div className="flex items-baseline gap-3">
                <span className="num text-3xl font-semibold text-primary">{d.trend.score.toFixed(0)}</span>
                <span className="text-xs text-muted-foreground">/ 100 · coverage {Math.round(d.trend.coverage * 100)}% · {fmtTimeAgo(d.trend.ts)}</span>
                <InfoTip>Attention score, not a quality or safety rating. Price contributes at most 10 points.</InfoTip>
              </div>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                {d.trend.components.map((c) => (
                  <div key={c.key} className={cn("rounded-md border bg-panel-2/50 p-2.5 text-[11px]", !c.hasData && "opacity-50")}>
                    <div className="flex justify-between font-medium"><span>{c.label}</span><span className="num">{c.points}/{c.maxPoints}</span></div>
                    <ScoreBar value={c.points} max={c.maxPoints} className="my-1.5" />
                    <div className="text-muted-foreground">{c.hasData ? c.detail : "No data, scored 0"}</div>
                  </div>
                ))}
              </div>
              {d.trend.flags.length > 0 && <ul className="list-disc pl-5 text-[11px] text-warn">{d.trend.flags.map((f) => <li key={f}>{f}</li>)}</ul>}
            </div>
          ) : (
            <EmptyState title="No trend score yet" />
          )}
        </TabsContent>

        <TabsContent value="news" className="panel mt-2">
          {d.news.length ? (
            <ul className="divide-y">
              {d.news.map((n) => (
                <li key={n.id} className="px-3 py-2.5">
                  <div className="text-[11px] text-muted-foreground">{NEWS_CATEGORY_LABELS[n.category]} · {n.source} · {fmtTimeAgo(n.publishedAt)}</div>
                  <a href={n.url} target="_blank" rel="noopener noreferrer" className="text-[13px] font-medium hover:text-primary">{n.title}</a>
                  {n.aiSummary && <p className="mt-0.5 text-xs text-muted-foreground"><span className="mr-1 rounded bg-info/15 px-1 text-[10px] text-info">AI</span>{n.aiSummary}</p>}
                  {n.misleadingFlags.length > 0 && <div className="mt-1 text-[10px] text-warn">⚠ {n.misleadingFlags.join(" · ")}</div>}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No news linked to this token" />
          )}
        </TabsContent>

        <TabsContent value="security" className="panel mt-2 p-3">
          <div className="grid gap-4 md:grid-cols-2">
          <div>
            <div className="mb-2 text-xs font-medium">Security providers</div>
            {d.security.length ? (
              <ul className="space-y-1.5 text-xs">
                {d.security.map((s) => (
                  <li key={s.provider} className="flex items-center justify-between rounded border bg-panel-2/50 px-2.5 py-1.5">
                    <span className="font-medium">{s.provider}</span>
                    <span className={s.ok ? "text-muted-foreground" : "text-warn"}>{s.ok ? `checked ${fmtTimeAgo(s.fetchedAt)}` : `failed: ${s.error?.slice(0, 80) ?? "error"}`}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-xs text-muted-foreground">No security provider has scanned this token yet.</div>
            )}
            <p className="mt-2 text-[10.5px] text-muted-foreground">Provider findings feed into the risk factors above. A clean provider result does not mean the token is safe.</p>
          </div>
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-medium"><Users className="h-3.5 w-3.5" /> Holder snapshots</div>
            {d.history.holders.length ? (
              <table className="w-full text-xs">
                <thead className="text-[10px] uppercase text-muted-foreground"><tr><th className="py-1 text-left">When</th><th className="text-right">Holders</th><th className="text-right">Top 10</th><th className="text-right">Top holder</th><th className="text-right">Source</th></tr></thead>
                <tbody>
                  {d.history.holders.slice(-8).reverse().map((h) => (
                    <tr key={h.ts} className="border-t border-border/60">
                      <td className="py-1">{fmtTimeAgo(h.ts)}</td>
                      <td className="num text-right">{fmtNum(h.holderCount)}</td>
                      <td className="num text-right">{h.top10Pct == null ? "—" : `${h.top10Pct.toFixed(1)}%`}</td>
                      <td className="num text-right">{h.topHolderPct == null ? "—" : `${h.topHolderPct.toFixed(1)}%`}</td>
                      <td className="text-right text-muted-foreground">{h.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="text-xs text-muted-foreground">No holder data. Not every provider reports holders for every chain.</div>
            )}
          </div>
          </div>
        </TabsContent>

        <TabsContent value="markets" className="panel mt-2 overflow-x-auto">
          {d.pairs.length ? (
            <table className="w-full text-xs">
              <thead className="text-[10px] uppercase text-muted-foreground"><tr className="border-b"><th className="px-3 py-2 text-left">Pool</th><th className="text-left">DEX</th><th className="text-right">Liquidity</th><th className="text-right">Volume 24h</th><th className="px-3 text-right">Created</th></tr></thead>
              <tbody>
                {d.pairs.map((p) => (
                  <tr key={p.id} className="border-b border-border/60 last:border-0">
                    <td className="px-3 py-1.5">
                      {p.url ? <a href={p.url} target="_blank" rel="noopener noreferrer" className="hover:text-primary">{t.symbol}/{p.quoteSymbol ?? "?"}</a> : `${t.symbol}/${p.quoteSymbol ?? "?"}`}
                      <span className="ml-2 font-mono text-[10px] text-muted-foreground">{p.pairAddress.slice(0, 6)}…{p.pairAddress.slice(-4)}</span>
                    </td>
                    <td>{p.dexId ?? "—"}</td>
                    <td className="num text-right">{fmtUsd(p.liquidityUsd, { compact: true })}</td>
                    <td className="num text-right">{fmtUsd(p.volume24h, { compact: true })}</td>
                    <td className="px-3 text-right text-muted-foreground">{fmtTimeAgo(p.pairCreatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState title="No pools recorded" />
          )}
        </TabsContent>

        <TabsContent value="history" className="panel mt-2 p-3">
          <ul className="space-y-1.5 text-xs">
            {d.discoveries.map((x) => (
              <li key={x.id} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                <span className="font-medium">{x.source}</span>
                <span className="text-muted-foreground">{fmtDateTime(x.discoveredAt)}</span>
              </li>
            ))}
          </ul>
          {d.history.risk.length > 0 && (
            <div className="mt-4">
              <div className="mb-1 text-xs font-medium">Risk label history</div>
              <div className="flex flex-wrap gap-1">
                {[...d.history.risk].reverse().map((r) => (
                  <span key={r.createdAt} title={fmtDateTime(r.createdAt)}><RiskBadge level={r.level} compact /></span>
                ))}
              </div>
            </div>
          )}
          <div className="mt-4 grid gap-2 text-[11px] text-muted-foreground sm:grid-cols-3">
            <div>Initial liquidity: <span className="num text-foreground">{fmtUsd(t.initialLiquidity, { compact: true })}</span></div>
            <div>Price at discovery: <span className="num text-foreground">{fmtPrice(t.priceAtDiscovery)}</span></div>
            <div>MCap at discovery: <span className="num text-foreground">{fmtUsd(t.marketCapAtDiscovery, { compact: true })}</span></div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Metric({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="bg-panel px-3 py-2">
      <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="num mt-0.5 text-[14px] font-medium">{value}</dd>
      {sub && <dd className="truncate text-[10px] text-muted-foreground">{sub}</dd>}
    </div>
  );
}
