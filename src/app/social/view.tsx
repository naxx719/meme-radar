"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Activity, Hash, MessagesSquare, Newspaper, Zap } from "lucide-react";
import { useApi, qs } from "@/lib/api";
import type { SourceStatus, Token } from "@/lib/types";
import { fmtNum, fmtPct, fmtTimeAgo } from "@/lib/format";
import { SOCIAL_SOURCE_LABELS } from "@/lib/labels";
import { PageHeader } from "@/components/shell/PageHeader";
import { ChainFilter, Panel, Segmented, useQueryState } from "@/components/common";
import { StackedBars } from "@/components/charts/Bars";
import { CompactList } from "@/components/token/CompactList";
import { TokenTable } from "@/components/token/TokenTable";
import { PostItem, type Post } from "@/components/feed/PostItem";
import { EmptyState, ErrorState, SourcePill, TableSkeleton } from "@/components/states";
import { SocialRadar, SourceClassBadge } from "./radar";
import { IntegrationsPanel, type Integration } from "../trending-early/view";

interface Resp {
  integrations?: Integration[];
  sources: SourceStatus[];
  top: Token[];
  fastest: Token[];
  timeline: { h: string; source: string; n: number }[];
  sentiment: Record<string, number>;
  emerging: { symbol: string; mentions: number; authors: number; firstSeen: string }[];
  posts: Post[];
  news: { id: string; title: string; url: string; source: string; sourceType: string; credibility: number; misleadingFlags: string[]; publishedAt: string; duplicateCount: number }[];
}

const COLORS: Record<string, string> = { X: "hsl(210 10% 75%)", REDDIT: "hsl(16 90% 55%)", YOUTUBE: "hsl(0 75% 55%)", TELEGRAM: "hsl(200 80% 55%)", DISCORD: "hsl(235 70% 65%)", NEWS: "hsl(45 80% 55%)" };

export function View() {
  const [chain, setChain] = useQueryState("chain");
  const [source, setSource] = useQueryState("source");
  const { data, error, isLoading, mutate } = useApi<Resp>(`/api/social${qs({ chain, source })}`);

  const bars = useMemo(() => {
    if (!data) return null;
    const hours: string[] = [];
    const now = new Date();
    now.setMinutes(0, 0, 0);
    for (let i = 47; i >= 0; i--) hours.push(new Date(now.getTime() - i * 3600000).toISOString());
    const srcs = [...new Set(data.timeline.map((t) => t.source))];
    const idx = new Map(hours.map((h, i) => [h.slice(0, 13), i]));
    const series = srcs.map((s) => {
      const values = new Array(hours.length).fill(0);
      for (const t of data.timeline) if (t.source === s) {
        const i = idx.get(new Date(t.h).toISOString().slice(0, 13));
        if (i !== undefined) values[i] += t.n;
      }
      return { label: SOCIAL_SOURCE_LABELS[s] ?? s, color: COLORS[s] ?? "hsl(var(--primary))", values };
    });
    return { labels: hours.map((h) => new Date(h).toLocaleString(undefined, { weekday: "short", hour: "2-digit" })), series };
  }, [data]);

  const sentTotal = Object.values(data?.sentiment ?? {}).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Social Media Radar"
        description="Public mentions from X, Reddit, YouTube, public Telegram channels and Discord channels the bot was invited to, plus public news feeds. Mentions are matched to tokens by contract address or unambiguous cashtag; duplicates and spam-like posts are excluded from counts. Every item links to its original source. Only official APIs and public channels are used; private communities are never accessed. Social posts are unverified claims."
        actions={<ChainFilter value={chain} onChange={setChain} />}
      />
      {data && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] text-muted-foreground">Platforms:</span>
          {data.sources.map((s) => <SourcePill key={s.id} s={s} />)}
        </div>
      )}
      {data?.integrations && data.integrations.length > 0 && <IntegrationsPanel items={data.integrations} active={data.integrations.filter((i) => i.state === "collecting" && !["rss", "cryptopanic"].includes(i.id)).length} />}
      {error && !data ? (
        <div className="panel"><ErrorState error={error} retry={() => mutate()} /></div>
      ) : (
        <>
          <div className="grid gap-4 xl:grid-cols-3">
            <Panel title="Mention volume, last 48h" icon={Activity} className="xl:col-span-2" bodyClassName="p-3" info="Genuine token mentions per hour, stacked by platform.">
              {!bars ? <TableSkeleton rows={4} /> : bars.series.length ? <StackedBars labels={bars.labels} series={bars.series} height={140} /> : <EmptyState title="No mentions recorded in the last 48h" />}
            </Panel>
            <Panel title="Sentiment (24h)" icon={MessagesSquare} bodyClassName="p-3" info="Share of non-spam posts by estimated sentiment. A lexicon is used unless AI refinement is enabled; it is approximate and not a market signal.">
              {sentTotal ? (
                <div className="space-y-2">
                  <div className="flex h-3 overflow-hidden rounded-full">
                    {(["positive", "neutral", "negative"] as const).map((k) => (
                      <div key={k} style={{ width: `${((data?.sentiment[k] ?? 0) / sentTotal) * 100}%` }} className={k === "positive" ? "bg-up" : k === "negative" ? "bg-down" : "bg-muted-foreground/40"} />
                    ))}
                  </div>
                  {(["positive", "neutral", "negative"] as const).map((k) => (
                    <div key={k} className="flex justify-between text-xs">
                      <span className="capitalize text-muted-foreground">{k}</span>
                      <span className="num">{fmtNum(data?.sentiment[k] ?? 0)} <span className="text-muted-foreground">({fmtPct(((data?.sentiment[k] ?? 0) / sentTotal) * 100, 0).replace("+", "")})</span></span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-xs text-muted-foreground">No posts in the last 24h.</div>
              )}
            </Panel>
          </div>

          <SocialRadar chain={chain} />

          <div className="grid gap-4 lg:grid-cols-3">
            <Panel title="Fastest-growing attention" icon={Zap} info="Last-hour mentions relative to the previous 23h hourly average. Requires ≥3 genuine mentions in the hour.">
              {isLoading && !data ? <TableSkeleton rows={5} /> : <CompactList tokens={data?.fastest ?? []} metric={(t) => <span className="num text-warn">{String(t.attentionRatio)}×</span>} empty="No unusual spikes right now." />}
            </Panel>
            <Panel title="Emerging cashtags (unresolved)" icon={Hash} info="Cashtags discussed by several authors that don't match a tracked token yet. The social discovery job looks them up on DexScreener. Not a recommendation; many are scams or unrelated.">
              {data?.emerging.length ? (
                <ul className="divide-y divide-border/60">
                  {data.emerging.map((e) => (
                    <li key={e.symbol} className="flex items-center justify-between px-3 py-1.5 text-xs">
                      <span className="font-mono font-medium">${e.symbol}</span>
                      <span className="text-muted-foreground">
                        {e.mentions} mentions · {e.authors} authors · first {fmtTimeAgo(e.firstSeen)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="px-3 py-8 text-center text-xs text-muted-foreground">No unresolved cashtags.</div>
              )}
            </Panel>
            <Panel title="Related news" icon={Newspaper} right={<Link href="/news" className="text-[11px] text-muted-foreground hover:text-foreground">News center</Link>}>
              {data?.news.length ? (
                <ul className="divide-y divide-border/60">
                  {data.news.map((n) => (
                    <li key={n.id} className="px-3 py-2">
                      <a href={n.url} target="_blank" rel="noopener noreferrer" className="line-clamp-2 text-xs hover:text-primary">{n.title}</a>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-muted-foreground"><SourceClassBadge c={["reddit", "x", "youtube"].includes(n.sourceType) || n.misleadingFlags.length || n.credibility < 0.5 ? "unverified" : "published"} /> {n.source} · {fmtTimeAgo(n.publishedAt)}{n.duplicateCount > 0 && ` · reported by ${n.duplicateCount + 1} outlets`}</div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="px-3 py-8 text-center text-xs text-muted-foreground">No recent news.</div>
              )}
            </Panel>
          </div>

          <Panel title="Most mentioned tokens (24h)" icon={MessagesSquare}>
            {isLoading && !data ? <TableSkeleton /> : data?.top.length ? (
              <TokenTable
                tokens={data.top}
                columns={["price", "change1h", "change24h", "mcap", "liquidity", "volume24h", "risk"]}
                extraColumn={{
                  label: "Mentions 24h · growth · authors · sentiment",
                  render: (t) => (
                    <span className="num whitespace-nowrap text-[12px]">
                      {fmtNum(t.mentions24h as number)} <span className={((t.mentionGrowthPct as number) ?? 0) >= 0 ? "text-up" : "text-down"}>{t.mentionGrowthPct == null ? "new" : fmtPct(t.mentionGrowthPct as number, 0)}</span> · {String(t.uniqueAuthors24h)} · {t.avgSentiment == null ? "—" : (t.avgSentiment as number).toFixed(2)}
                    </span>
                  ),
                }}
              />
            ) : (
              <EmptyState title="No token mentions yet" description="Mentions appear once at least one social platform is configured and its job has run." />
            )}
          </Panel>

          <Panel
            title="Live feed"
            icon={Activity}
            right={
              <Segmented
                value={source}
                onChange={setSource}
                options={[{ value: "", label: "All" }, ...["X", "REDDIT", "YOUTUBE", "TELEGRAM", "DISCORD"].map((s) => ({ value: s, label: SOCIAL_SOURCE_LABELS[s] }))]}
              />
            }
          >
            {data?.posts.length ? (
              <ul className="divide-y divide-border/60">
                {data.posts.map((p) => <PostItem key={p.id} p={p} />)}
              </ul>
            ) : (
              <EmptyState title="No posts in the last 48h" description={source ? "Try another platform." : undefined} />
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
