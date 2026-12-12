"use client";
import { useEffect, useRef } from "react";
import { createChart, CandlestickSeries, AreaSeries, HistogramSeries, ColorType, type IChartApi, type UTCTimestamp } from "lightweight-charts";

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

const css = (v: string) => `hsl(${getComputedStyle(document.documentElement).getPropertyValue(v).trim()})`;

/** Candles when OHLCV is available, otherwise an area chart of recorded price history. */
export function PriceChart({ candles, line, height = 360 }: { candles?: Candle[]; line?: { time: number; value: number }[]; height?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const chart = createChart(ref.current, {
      height,
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: css("--muted-foreground"), fontFamily: "var(--font-geist-mono)", fontSize: 11 },
      grid: { vertLines: { color: css("--border") }, horzLines: { color: css("--border") } },
      rightPriceScale: { borderColor: css("--border") },
      timeScale: { borderColor: css("--border"), timeVisible: true, secondsVisible: false },
      crosshair: { mode: 1 },
      localization: { priceFormatter: (p: number) => (p >= 1 ? p.toFixed(4) : p.toPrecision(4)) },
    });
    chartRef.current = chart;
    const up = css("--up");
    const down = css("--down");
    if (candles?.length) {
      const s = chart.addSeries(CandlestickSeries, { upColor: up, downColor: down, borderVisible: false, wickUpColor: up, wickDownColor: down, priceFormat: { type: "price", precision: 10, minMove: 1e-10 } });
      s.setData(candles.map((c) => ({ time: c.time as UTCTimestamp, open: c.open, high: c.high, low: c.low, close: c.close })));
      const v = chart.addSeries(HistogramSeries, { priceScaleId: "vol", priceFormat: { type: "volume" } });
      chart.priceScale("vol").applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
      v.setData(candles.map((c) => ({ time: c.time as UTCTimestamp, value: c.volume, color: c.close >= c.open ? `${up.replace(")", " / 0.35)")}` : `${down.replace(")", " / 0.35)")}` })));
    } else if (line?.length) {
      const first = line[0].value;
      const last = line[line.length - 1].value;
      const color = last >= first ? up : down;
      const s = chart.addSeries(AreaSeries, { lineColor: color, topColor: color.replace(")", " / 0.25)"), bottomColor: color.replace(")", " / 0)"), lineWidth: 2, priceFormat: { type: "price", precision: 10, minMove: 1e-10 } });
      const seen = new Set<number>();
      s.setData(line.filter((p) => !seen.has(p.time) && seen.add(p.time)).map((p) => ({ time: p.time as UTCTimestamp, value: p.value })));
    }
    chart.timeScale().fitContent();
    return () => {
      chart.remove();
      chartRef.current = null;
    };
  }, [candles, line, height]);

  return <div ref={ref} style={{ height }} className="w-full" />;
}
