"use client";
import { useMemo, useState } from "react";
import { useApi } from "@/lib/api";
import { PriceChart, type Candle } from "@/components/charts/PriceChart";
import { Segmented } from "@/components/common";
import { Skeleton } from "@/components/ui/skeleton";

const TFS = ["5m", "15m", "1h", "4h", "1d"] as const;

export function ChartPanel({ base, history }: { base: string; history: { t: string; p: number }[] }) {
  const [tf, setTf] = useState<(typeof TFS)[number]>("15m");
  const [mode, setMode] = useState<"candles" | "recorded">("candles");
  const { data, isLoading } = useApi<{ candles: Candle[]; available: boolean; reason?: string; source?: string }>(mode === "candles" ? `${base}/ohlcv?tf=${tf}` : null, { refreshInterval: 60000 });
  const line = useMemo(() => history.map((h) => ({ time: Math.floor(new Date(h.t).getTime() / 1000), value: h.p })), [history]);
  const useCandles = mode === "candles" && data?.available && data.candles.length > 0;
  return (
    <div className="p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Segmented value={mode} onChange={setMode} options={[{ value: "candles", label: "Candles" }, { value: "recorded", label: "Recorded history" }]} />
        {mode === "candles" && <Segmented value={tf} onChange={setTf} options={TFS.map((t) => ({ value: t, label: t }))} />}
        <span className="ml-auto text-[11px] text-muted-foreground">
          {useCandles ? `OHLCV from ${data?.source}` : mode === "candles" && data && !data.available ? data.reason : `${history.length} points recorded by MemeRadar (7d)`}
        </span>
      </div>
      {mode === "candles" && isLoading && !data ? (
        <Skeleton className="h-[360px] w-full" />
      ) : useCandles ? (
        <PriceChart key={`c-${tf}`} candles={data!.candles} />
      ) : line.length > 1 ? (
        <PriceChart key="line" line={line} />
      ) : (
        <div className="grid h-[360px] place-items-center text-xs text-muted-foreground">No price history yet. It builds up as the market job records snapshots.</div>
      )}
    </div>
  );
}
