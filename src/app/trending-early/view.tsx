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
import { ResearchBrief } from "@/components/detail/ResearchBrief";
import { useLiveToken, useWatchTokens } from "@/components/shell/LiveProvider";

interface Trend {
  components: TrendComponent[];
  flags: string[];
  coverage: number;
  marketScore: number | null;
  socialScore: number | null;
  confidence: number | null;
  mentions1h: number;
  mentions24h: number;
  uniqueAuthors1h: number;
  uniqueSources24h: number;
  at: string;
}
type Item = Token & { trendHistory: number[]; trend: Trend | null };
export interface Integration {
  id: string;
  label: string;
  state: "collecting" | "configured_idle" | "error" | "needs_config" | "disabled";
  mode: string;
  needs: string[];
  howTo: string;
  lastSuccessAt: string | null;
  lastItemCount: number | null;
  lastError: string | null;
}

export function View() {
  const [chain, setChain] = useQueryState("chain");
  const { data, error, isLoading, mutate } = useApi<{ socialSourcesActive: number; integrations: Integration[]; excludedUnreliable: number; items: Item[] }>(`/api/trending-early${qs({ chain })}`);
  useWatchTokens((data?.items ?? []).map((t) => t.id));
  return (
    <div>
      <PageHeader
        title="Trending Early"
        description="Tokens gaining attention before the crowd. Market momentum and social momentum are scored separately against meaningful baselines, then combined and scaled by confidence, so missing data can never produce a high score. Tokens whose data fails quality checks are not ranked. The score measures attention, not quality or safety."
        actions={<ChainFilter value={chain} onChange={setChain} />}
      />
      <Methodology />
      {data && <IntegrationsPanel items={data.integrations} active={data.socialSourcesActive} />}
      {!!data?.excludedUnreliable && (
        <p className="mb-2 text-[11px] text-muted-foreground">{data.excludedUnreliable} token(s) with a score were left out because their data failed quality checks (unconfirmed pair, stale or inconsistent prices, suspicious volume).</p>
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
  const [brief, setBrief] = useState(false);
  const tr = token.trend;
  const hasSocial = tr?.socialScore !== null && tr?.socialScore !== undefined;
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
        <div className="w-32 text-[11px] leading-tight">
          <div>
            <span className="text-muted-foreground">Market </span>
            <span className="num">{tr?.marketScore != null ? tr.marketScore.toFixed(0) : "n/a"}</span>
            <span className="text-muted-foreground"> · Social </span>
            <span className="num">{tr?.socialScore != null ? tr.socialScore.toFixed(0) : "unknown"}</span>
          </div>
          <div className={cn("text-muted-foreground", tr?.confidence != null && tr.confidence < 0.5 && "text-warn")}>
            Confidence {tr?.confidence != null ? `${Math.round(tr.confidence * 100)}%` : "n/a"}
          </div>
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
            <div className="text-[11px] text-muted-foreground">social activity unknown</div>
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
          <div className="col-span-full -mb-1 mt-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Market momentum {tr.marketScore != null ? `· ${tr.marketScore.toFixed(0)}/100` : ""}
          </div>
          {tr.components.filter((c) => (c.group ?? "market") === "market").map((c) => (
            <Component key={c.key} c={c} />
          ))}
          <div className="col-span-full -mb-1 mt-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Social momentum {tr.socialScore != null ? `· ${tr.socialScore.toFixed(0)}/100` : "· unknown"}
          </div>
          {tr.components.filter((c) => c.group === "social").map((c) => (
            <Component key={c.key} c={c} />
          ))}
          <div className="col-span-full flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            <span>Data coverage {Math.round(tr.coverage * 100)}%</span>
            {tr.confidence != null && <span>· confidence {Math.round(tr.confidence * 100)}%</span>}
            <span>· computed {fmtTimeAgo(tr.at)}</span>
            {tr.flags.map((f) => (
              <span key={f} className="inline-flex items-center gap-1 rounded border border-warn/40 bg-warn/10 px-1.5 py-0.5 text-warn">
                <AlertTriangle className="h-3 w-3" /> {f}
              </span>
            ))}
            <button onClick={() => setBrief((b) => !b)} className="ml-auto rounded border px-2 py-0.5 text-foreground hover:bg-accent">{brief ? "Hide research brief" : "Research brief"}</button>
          </div>
          {brief && (
            <div className="col-span-full rounded border bg-background/40 p-2">
              <ResearchBrief endpoint={`/api/tokens/${t.chainId}/${encodeURIComponent(t.address)}/research`} compact />
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function Component({ c }: { c: TrendComponent }) {
  return (
    <div className={cn("text-[11px]", !c.hasData && "opacity-50")}>
      <div className="flex justify-between">
        <span>{c.label}</span>
        <span className="num">{c.hasData ? `${c.points}/${c.maxPoints}` : "unknown"}</span>
      </div>
      <ScoreBar value={c.points} max={c.maxPoints} className="my-1" />
      <div className="text-muted-foreground">{c.detail}</div>
    </div>
  );
}

const STATE_STYLE: Record<Integration["state"], [string, string]> = {
  collecting: ["Collecting", "border-up/40 bg-up/10 text-up"],
  configured_idle: ["Configured, no data yet", "border-border bg-panel-2 text-muted-foreground"],
  error: ["Failing", "border-down/40 bg-down/10 text-down"],
  needs_config: ["Needs configuration", "border-warn/40 bg-warn/10 text-warn"],
  disabled: ["Off", "border-border bg-panel-2 text-muted-foreground"],
};

export function IntegrationsPanel({ items, active }: { items: Integration[]; active: number }) {
  const [open, setOpen] = useState(active === 0);
  return (
    <div className="panel mb-3 px-3 py-2 text-xs">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full flex-wrap items-center gap-2 text-left">
        {active === 0 ? <AlertTriangle className="h-3.5 w-3.5 text-warn" /> : <Flame className="h-3.5 w-3.5 text-up" />}
        <span className="font-medium">Social & news integrations</span>
        <span className="text-muted-foreground">{active === 0 ? "no social source is collecting: social momentum is unknown and scores are market-only (capped)" : `${active} social source(s) collecting`}</span>
        <span className="ml-auto flex flex-wrap gap-1">
          {items.map((i) => (
            <span key={i.id} className={cn("rounded border px-1.5 py-0.5 text-[10px]", STATE_STYLE[i.state][1])}>{i.label}</span>
          ))}
        </span>
        <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ul className="mt-2 divide-y divide-border/60">
          {items.map((i) => (
            <li key={i.id} className="grid gap-1 py-1.5 md:grid-cols-[160px_150px_1fr]">
              <span className="font-medium">{i.label}</span>
              <span><span className={cn("rounded border px-1.5 py-0.5 text-[10px]", STATE_STYLE[i.state][1])}>{STATE_STYLE[i.state][0]}</span></span>
              <span className="text-muted-foreground">
                {i.mode}
                {i.lastSuccessAt && <> · last collected {fmtTimeAgo(i.lastSuccessAt)}{i.lastItemCount != null ? ` (${i.lastItemCount} items)` : ""}</>}
                {i.lastError && <span className="text-down"> · {i.lastError.slice(0, 160)}</span>}
                {i.needs.length > 0 && i.state !== "collecting" && <> · needs <code className="text-foreground">{i.needs.join(", ")}</code></>}
                <span className="block text-[11px]">{i.howTo}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Methodology() {
  const rows = [
    ["Market", "Volume acceleration", 35, "1h volume vs. a baseline: the median of our own recorded hourly volumes (1–24h ago), or provider windows only once the token is 6h+ old. The baseline never drops below $500/h, and a token without a baseline gets no acceleration points. Full credit needs ≥ $20k in the hour."],
    ["Market", "Buy pressure", 15, "Share of buys among 1h transactions (needs ≥ 30); 50% scores 0, 70% full credit"],
    ["Market", "Participation", 15, "Unique traders in 1h (Jupiter) or transactions, weighted by Jupiter's organic score where reported"],
    ["Market", "Liquidity growth", 15, "Pool liquidity change over ~6h from our own history"],
    ["Market", "Holder growth", 10, "Holder count change over 24h where a provider reports holders"],
    ["Market", "Price movement", 10, "1h change, capped at +50%; falling prices score 0"],
    ["Social", "Mention acceleration", 35, "Genuine mentions in the last hour vs. the previous 23h (needs ≥ 3)"],
    ["Social", "Unique-author growth", 25, "Distinct authors in the last hour vs. before"],
    ["Social", "Source diversity", 15, "Number of platforms discussing the token in 24h"],
    ["Social", "Discussion depth", 25, "Genuine 24h mentions, limited by the number of distinct authors"],
  ] as const;
  return (
    <details className="panel mb-4 px-3 py-2 text-xs">
      <summary className="cursor-pointer select-none text-muted-foreground hover:text-foreground">How the score works</summary>
      <p className="mt-2 text-muted-foreground">
        Combined score = 60% market + 40% social when social data exists; otherwise 80% of the market score, capped at 80. The result is then scaled by confidence (data coverage × baseline quality × social availability × data quality). Unknown inputs are shown as unknown, never as zero activity.
      </p>
      <table className="mt-2 w-full max-w-4xl">
        <tbody>
          {rows.map(([g, l, p, d]) => (
            <tr key={l} className="border-t border-border/60">
              <td className="py-1 pr-3 text-muted-foreground">{g}</td>
              <td className="py-1 pr-3 font-medium">{l}</td>
              <td className="num py-1 pr-3 text-primary">{p}</td>
              <td className="py-1 text-muted-foreground">{d}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-muted-foreground">
        Gates and penalties: liquidity under $10k or 1h volume under $2k caps market momentum at 15. 24h volume above 30× liquidity, Jupiter organic score under 20, or a failed volume-pattern check cuts market momentum by 70%. Social momentum is reduced for spam/duplicate share above 30%, one author writing over 40% of mentions, bursts (over 60% of an hour&apos;s mentions within 5 minutes) and a majority of authors with accounts under 30 days old. Data that fails quality checks caps the score at 20.
      </p>
    </details>
  );
}
