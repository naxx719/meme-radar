"use client";
import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useApi } from "@/lib/api";
import { CHAINS } from "@/lib/chains";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Tip } from "@/components/ui/tooltip";
import { Info } from "lucide-react";

export function useMeta() {
  return useApi<{ chains: string[]; mockDataAllowed: boolean }>("/api/meta", { refreshInterval: 0 });
}

/** Segmented chain filter limited to chains enabled on the server. */
export function ChainFilter({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { data } = useMeta();
  const chains = CHAINS.filter((c) => data?.chains.includes(c.id));
  return (
    <div className="flex flex-wrap gap-1 rounded-md border bg-panel p-0.5">
      {[{ id: "", shortName: "All", color: "" }, ...chains].map((c) => (
        <button
          key={c.id || "all"}
          onClick={() => onChange(c.id)}
          className={cn("inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground", value === c.id && "bg-accent text-foreground")}
        >
          {c.color && <span className="h-1.5 w-1.5 rounded-full" style={{ background: c.color }} />}
          {c.shortName}
        </button>
      ))}
    </div>
  );
}

export function Panel({ title, icon: Icon, info, right, children, className, bodyClassName }: { title: React.ReactNode; icon?: React.ElementType; info?: React.ReactNode; right?: React.ReactNode; children: React.ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <section className={cn("panel flex flex-col overflow-hidden", className)}>
      <header className="flex items-center gap-2 border-b px-3 py-2.5">
        {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
        <h2 className="text-[13px] font-medium">{title}</h2>
        {info && <InfoTip>{info}</InfoTip>}
        <div className="ml-auto">{right}</div>
      </header>
      <div className={cn("flex-1", bodyClassName)}>{children}</div>
    </section>
  );
}

export function InfoTip({ children }: { children: React.ReactNode }) {
  return (
    <Tip content={<div className="max-w-xs">{children}</div>}>
      <Info className="h-3.5 w-3.5 cursor-help text-muted-foreground/70" />
    </Tip>
  );
}

export function Stat({ label, value, sub, className }: { label: string; value: React.ReactNode; sub?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("panel px-3 py-2.5", className)}>
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="num mt-1 text-lg font-semibold">{value}</div>
      {sub && <div className="mt-0.5 text-[11px] text-muted-foreground">{sub}</div>}
    </div>
  );
}

export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-2 border-t px-3 py-2 text-xs text-muted-foreground">
      <span>
        {(page - 1) * pageSize + 1}–{Math.min(total, page * pageSize)} of {total.toLocaleString()}
      </span>
      <div className="flex items-center gap-1">
        <Button size="xs" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
          <ChevronLeft />
        </Button>
        <span className="px-2">
          {page} / {pages}
        </span>
        <Button size="xs" variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}

/** Small segmented control. */
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: React.ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-md border bg-panel p-0.5">
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)} className={cn("rounded px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground", value === o.value && "bg-accent text-foreground")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Persist simple UI state in the query string so views are shareable. */
export function useQueryState(key: string, initial = ""): [string, (v: string) => void] {
  // Next keeps useSearchParams in sync with history.replaceState, so the URL is the only state.
  const v = useSearchParams().get(key) ?? initial;
  const set = React.useCallback(
    (nv: string) => {
      const u = new URL(window.location.href);
      if (nv) u.searchParams.set(key, nv);
      else u.searchParams.delete(key);
      window.history.replaceState(null, "", u);
    },
    [key],
  );
  return [v, set];
}
