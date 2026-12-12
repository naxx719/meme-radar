"use client";
import { Tip } from "@/components/ui/tooltip";

/** Stacked hourly bars (SVG). series: [{ label, color, values }] aligned to `labels`. */
export function StackedBars({ labels, series, height = 120 }: { labels: string[]; series: { label: string; color: string; values: number[] }[]; height?: number }) {
  const totals = labels.map((_, i) => series.reduce((s, x) => s + (x.values[i] ?? 0), 0));
  const max = Math.max(1, ...totals);
  return (
    <div>
      <div className="flex items-end gap-[2px]" style={{ height }}>
        {labels.map((l, i) => (
          <Tip key={i} content={<div><div className="font-medium">{l}</div>{series.map((s) => <div key={s.label} className="flex justify-between gap-3"><span>{s.label}</span><span className="font-mono">{s.values[i] ?? 0}</span></div>)}</div>}>
            <div className="flex h-full min-w-[3px] flex-1 flex-col-reverse">
              {series.map((s) => (
                <div key={s.label} style={{ height: `${((s.values[i] ?? 0) / max) * 100}%`, background: s.color }} className="w-full first:rounded-b-sm last:rounded-t-sm" />
              ))}
            </div>
          </Tip>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-muted-foreground">
        {series.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ScoreBar({ value, max, className }: { value: number; max: number; className?: string }) {
  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full bg-muted ${className ?? ""}`}>
      <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
    </div>
  );
}
