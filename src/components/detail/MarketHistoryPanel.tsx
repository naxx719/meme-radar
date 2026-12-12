"use client";
import { useEffect, useRef } from "react";
import { AreaSeries, ColorType, createChart, HistogramSeries, type UTCTimestamp } from "lightweight-charts";
import { fmtNum, fmtPct, fmtTimeAgo, fmtUsd } from "@/lib/format";
import { EmptyState } from "@/components/states";

const css = (v: string) => `hsl(${getComputedStyle(document.documentElement).getPropertyValue(v).trim()})`;

/** Liquidity (area, left) and hourly trading volume (bars) from MemeRadar's own recorded history. */
export function MarketHistoryPanel({ liquidity, volume }: { liquidity: { t: string; l: number }[]; volume: { t: string; v: number }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const enough = liquidity.length >= 2 || volume.length >= 2;
  useEffect(() => {
    if (!ref.current || !enough) return;
    const chart = createChart(ref.current, {
      height: 240,
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: css("--muted-foreground"), fontFamily: "var(--font-geist-mono)", fontSize: 11 },
      grid: { vertLines: { color: css("--border") }, horzLines: { color: css("--border") } },
      rightPriceScale: { borderColor: css("--border") },
      leftPriceScale: { visible: true, borderColor: css("--border") },
      timeScale: { borderColor: css("--border"), timeVisible: true, secondsVisible: false },
      localization: { priceFormatter: (p: number) => fmtUsd(p) },
    });
    const primary = css("--primary");
    const ts = (s: string) => Math.floor(new Date(s).getTime() / 1000) as UTCTimestamp;
    if (volume.length) {
      const v = chart.addSeries(HistogramSeries, { priceScaleId: "right", color: primary.replace(")", " / 0.35)"), priceFormat: { type: "custom", formatter: (p: number) => fmtUsd(p) } });
      v.setData(volume.map((x) => ({ time: ts(x.t), value: x.v })));
    }
    if (liquidity.length) {
      const up = css("--up");
      const l = chart.addSeries(AreaSeries, { priceScaleId: "left", lineColor: up, topColor: up.replace(")", " / 0.2)"), bottomColor: up.replace(")", " / 0)"), lineWidth: 2, priceFormat: { type: "custom", formatter: (p: number) => fmtUsd(p) } });
      l.setData(liquidity.map((x) => ({ time: ts(x.t), value: x.l })));
    }
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [liquidity, volume, enough]);

  if (!enough) return <EmptyState title="Not enough history yet" description="Liquidity and volume history build up as MemeRadar records market snapshots for this token." />;
  return (
    <div className="p-2">
      <div ref={ref} className="w-full" style={{ height: 240 }} />
      <div className="mt-1 flex flex-wrap gap-4 px-1 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-up" /> Liquidity (left axis, hourly average)</span>
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-primary/40" /> Volume per hour (right axis)</span>
        <span>Source: MemeRadar snapshots of DexScreener / GeckoTerminal data, last 7 days</span>
      </div>
    </div>
  );
}

const BUCKET_LABEL: Record<string, string> = { top_10: "Top 10 holders", "11_30": "Holders 11–30", "31_50": "Holders 31–50", rest: "Everyone else" };

/** Holder distribution buckets (as reported by the provider) and social sentiment counts. */
export function HoldersSentimentPanel({
  dist,
  holders,
  top10Pct,
  sentiment,
}: {
  dist: { ts: string; source: string; holderCount: number | null; top10Pct: number | null; buckets: Record<string, number> } | null;
  holders: number | null;
  top10Pct: number | null;
  sentiment: Record<string, number>;
}) {
  const buckets = dist ? Object.entries(dist.buckets).filter(([, v]) => typeof v === "number") : [];
  const sentTotal = (sentiment.positive ?? 0) + (sentiment.neutral ?? 0) + (sentiment.negative ?? 0);
  return (
    <div className="space-y-4 p-3 text-xs">
      <div>
        <div className="mb-1.5 flex items-baseline justify-between">
          <span className="font-medium">Holder distribution</span>
          <span className="text-[10.5px] text-muted-foreground">{holders != null ? `${fmtNum(holders)} holders` : "holder count n/a"}</span>
        </div>
        {buckets.length ? (
          <>
            <div className="space-y-1.5">
              {buckets.map(([k, v]) => (
                <div key={k}>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-muted-foreground">{BUCKET_LABEL[k] ?? k}</span>
                    <span className="num">{v.toFixed(1)}%</span>
                  </div>
                  <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className={`h-full rounded-full ${k === "top_10" && v > 50 ? "bg-down" : k === "top_10" && v > 30 ? "bg-warn" : "bg-primary"}`} style={{ width: `${Math.min(100, v)}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-1.5 text-[10px] text-muted-foreground">Share of supply · {dist!.source} · {fmtTimeAgo(dist!.ts)}</div>
          </>
        ) : top10Pct != null ? (
          <div className="text-[11px]">
            Top 10 holders control <span className="num font-medium">{fmtPct(top10Pct, 1).replace("+", "")}</span> of supply. No full distribution was reported.
          </div>
        ) : (
          <div className="text-[11px] text-muted-foreground">Unavailable: no provider reported a holder distribution for this token.</div>
        )}
      </div>
      <div>
        <div className="mb-1.5 flex items-baseline justify-between">
          <span className="font-medium">Social sentiment (7d)</span>
          <span className="text-[10.5px] text-muted-foreground">{sentTotal} genuine posts</span>
        </div>
        {sentTotal ? (
          <>
            <div className="flex h-2.5 overflow-hidden rounded-full">
              {(["positive", "neutral", "negative"] as const).map((k) => (
                <div key={k} style={{ width: `${((sentiment[k] ?? 0) / sentTotal) * 100}%` }} className={k === "positive" ? "bg-up" : k === "negative" ? "bg-down" : "bg-muted-foreground/40"} />
              ))}
            </div>
            <div className="mt-1 flex justify-between text-[10.5px] text-muted-foreground">
              <span className="text-up">{sentiment.positive ?? 0} positive</span>
              <span>{sentiment.neutral ?? 0} neutral</span>
              <span className="text-down">{sentiment.negative ?? 0} negative</span>
            </div>
            <div className="mt-1 text-[10px] text-muted-foreground">Estimated per post (keyword lexicon, or AI when enabled). Approximate; not a market signal.</div>
          </>
        ) : (
          <div className="text-[11px] text-muted-foreground">Unavailable: no genuine social posts about this token were collected in the last 7 days.</div>
        )}
      </div>
    </div>
  );
}
