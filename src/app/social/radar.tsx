"use client";
import Link from "next/link";
import { AlertOctagon, BadgeCheck, Layers, Users } from "lucide-react";
import { useApi, qs } from "@/lib/api";
import { fmtNum, fmtPct, fmtTimeAgo } from "@/lib/format";
import { SOCIAL_SOURCE_LABELS } from "@/lib/labels";
import { Panel } from "@/components/common";
import { TokenLogo, tokenHref } from "@/components/token/bits";
import { TableSkeleton } from "@/components/states";

interface TokenRef { id: string; symbol: string; chainId: string; address: string; logoUrl?: string | null }
interface Radar {
  narratives: { key: string; label: string; total: number; previousTotal: number; growthPct: number | null; current: { tokens: number; posts: number; news: number }; exampleTokens: TokenRef[] }[];
  influencers: { source: string; author: string; followers: number | null; posts: number; tokens: number; engagement: number; lastAt: string; url: string | null }[];
  warnings: { id: string; kind: "news" | "social"; sourceClass: "published" | "unverified"; title: string; url: string | null; source: string; publishedAt: string; terms: string[]; flags: string[]; tokens: TokenRef[] }[];
  counts: { tokens: number; posts: number; news: number };
}

/** Label separating publisher news from unverified claims. */
export function SourceClassBadge({ c }: { c: "published" | "unverified" }) {
  return c === "published" ? (
    <span className="inline-flex items-center gap-0.5 rounded border border-primary/30 px-1 text-[9.5px] text-primary" title="Published by a news outlet's feed. Publication is not proof that every claim is accurate.">
      <BadgeCheck className="h-2.5 w-2.5" /> Published news
    </span>
  ) : (
    <span className="rounded border border-warn/30 px-1 text-[9.5px] text-warn" title="Social post, low-credibility source or flagged item: treat as an unconfirmed claim or rumor.">
      Unverified claim
    </span>
  );
}

export function SocialRadar({ chain }: { chain: string | null }) {
  const { data } = useApi<Radar>(`/api/social/radar${qs({ chain })}`, { refreshInterval: 60000 });
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Trending meme narratives"
          icon={Layers}
          info="Themes detected by transparent keyword groups in the names of tokens launched in the last 24h, genuine social posts and news headlines. Growth compares with the previous 24h. A busy narrative is not a signal of quality."
        >
          {!data ? (
            <TableSkeleton rows={6} />
          ) : data.narratives.length ? (
            <ul className="divide-y divide-border/60">
              {data.narratives.map((nr) => (
                <li key={nr.key} className="flex items-center gap-3 px-3 py-2 text-xs">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{nr.label}</div>
                    <div className="text-[10.5px] text-muted-foreground">
                      {nr.current.tokens} new tokens · {nr.current.posts} posts · {nr.current.news} headlines
                    </div>
                  </div>
                  <div className="flex -space-x-1.5">
                    {nr.exampleTokens.slice(0, 4).map((t) => (
                      <Link key={t.id} href={tokenHref(t)} title={`$${t.symbol}`}>
                        <TokenLogo src={t.logoUrl} symbol={t.symbol} size={20} className="ring-2 ring-panel" />
                      </Link>
                    ))}
                  </div>
                  <div className="w-20 text-right">
                    <div className="num font-medium">{fmtNum(nr.total)}</div>
                    <div className={`num text-[10.5px] ${nr.growthPct === null ? "text-muted-foreground" : nr.growthPct >= 0 ? "text-up" : "text-down"}`}>{nr.growthPct === null ? "new" : fmtPct(nr.growthPct, 0)}</div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-3 py-8 text-center text-xs text-muted-foreground">No narrative activity in the collected data for the last 24h.</div>
          )}
        </Panel>

        <Panel
          title="Influential accounts discussing tokens (24h)"
          icon={Users}
          info="Authors of genuine posts that mention tracked tokens, ranked by follower count (where the platform reports it) and engagement. Influence is not credibility; paid promotion is common."
        >
          {!data ? (
            <TableSkeleton rows={6} />
          ) : data.influencers.length ? (
            <ul className="divide-y divide-border/60">
              {data.influencers.map((i) => (
                <li key={`${i.source}:${i.author}`} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                  <div className="min-w-0">
                    {i.url ? (
                      <a href={i.url} target="_blank" rel="noopener noreferrer" className="font-medium hover:text-primary">{i.author}</a>
                    ) : (
                      <span className="font-medium">{i.author}</span>
                    )}
                    <div className="text-[10.5px] text-muted-foreground">
                      {SOCIAL_SOURCE_LABELS[i.source] ?? i.source} · {i.followers != null ? `${fmtNum(i.followers)} followers` : "followers n/a"} · last {fmtTimeAgo(i.lastAt)}
                    </div>
                  </div>
                  <div className="num shrink-0 text-right text-[11px] text-muted-foreground">
                    {i.posts} posts · {i.tokens} tokens
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-3 py-8 text-center text-xs text-muted-foreground">No account has discussed a tracked token in the last 24h, or no social platform is configured.</div>
          )}
        </Panel>
      </div>

      <Panel
        title="Scam & negative-news watch (24h)"
        icon={AlertOctagon}
        info="Headlines and genuine posts containing words such as rug, scam, exploit, hack, drain or phishing, plus articles categorised as security incidents. Keyword matches can be false positives; open the source before drawing conclusions."
      >
        {!data ? (
          <TableSkeleton rows={4} />
        ) : data.warnings.length ? (
          <ul className="divide-y divide-border/60">
            {data.warnings.map((w) => (
              <li key={w.id} className="px-3 py-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <SourceClassBadge c={w.sourceClass} />
                  {w.terms.slice(0, 3).map((t) => (
                    <span key={t} className="rounded bg-down/10 px-1 text-[9.5px] text-down">{t}</span>
                  ))}
                  {w.tokens.slice(0, 3).map((t) => (
                    <Link key={t.id} href={tokenHref(t)} className="rounded bg-muted px-1 font-mono text-[10px] hover:text-primary">${t.symbol}</Link>
                  ))}
                </div>
                {w.url ? (
                  <a href={w.url} target="_blank" rel="noopener noreferrer" className="mt-1 line-clamp-2 block text-xs hover:text-primary">{w.title}</a>
                ) : (
                  <div className="mt-1 line-clamp-2 text-xs">{w.title}</div>
                )}
                <div className="mt-0.5 text-[10px] text-muted-foreground">
                  {w.source} · <time dateTime={w.publishedAt} title={new Date(w.publishedAt).toLocaleString()}>{fmtTimeAgo(w.publishedAt)}</time>
                  {w.flags.length > 0 && <span className="text-warn"> · flagged: {w.flags.slice(0, 2).join(", ")}</span>}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-3 py-8 text-center text-xs text-muted-foreground">No negative headlines or scam-related posts in the last 24h of collected data.</div>
        )}
      </Panel>
    </>
  );
}
