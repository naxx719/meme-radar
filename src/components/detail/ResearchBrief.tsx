"use client";
import { ExternalLink } from "lucide-react";
import { useApi } from "@/lib/api";
import { fmtTimeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { TableSkeleton, ErrorState } from "@/components/states";

interface Item { kind: "fact" | "rumor" | "interpretation"; text: string; source: string; url?: string | null; at?: string | null }
interface Brief { symbol: string; generatedAt: string; sections: { key: string; title: string; items: Item[] }[]; ai: { model: string | null; at: string; headline: string } | null }

const KIND: Record<Item["kind"], [string, string]> = {
  fact: ["Fact", "border-up/40 text-up"],
  rumor: ["Unverified claim", "border-warn/40 text-warn"],
  interpretation: ["Interpretation", "border-primary/40 text-primary"],
};

/** Research brief with every item labelled fact / unverified claim / interpretation, with source and time. */
export function ResearchBrief({ endpoint, compact = false }: { endpoint: string; compact?: boolean }) {
  const { data, error, mutate } = useApi<Brief>(endpoint, { refreshInterval: 120000 });
  if (error && !data) return <ErrorState error={error} retry={() => mutate()} />;
  if (!data) return <TableSkeleton rows={4} />;
  return (
    <div className={cn("text-[12px]", compact ? "space-y-2" : "space-y-3 p-3")}>
      <div className="flex flex-wrap gap-1.5 text-[10px] text-muted-foreground">
        {Object.entries(KIND).map(([k, [label, cls]]) => <span key={k} className={cn("rounded border px-1.5", cls)}>{label}</span>)}
        <span>· built {fmtTimeAgo(data.generatedAt)} from collected data; nothing here is a recommendation.</span>
      </div>
      {data.ai && <p className="text-[12px]"><span className="text-[10px] uppercase tracking-wide text-primary">AI headline ({data.ai.model}, {fmtTimeAgo(data.ai.at)}):</span> {data.ai.headline}</p>}
      <div className={cn("grid gap-3", compact ? "md:grid-cols-2 xl:grid-cols-3" : "md:grid-cols-2")}>
        {data.sections.map((s) => (
          <section key={s.key}>
            <h4 className="mb-1 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">{s.title}</h4>
            <ul className="space-y-1">
              {s.items.map((i, k) => (
                <li key={k} className="leading-snug">
                  <span className={cn("mr-1 rounded border px-1 text-[9.5px]", KIND[i.kind][1])}>{KIND[i.kind][0]}</span>
                  {i.text}
                  <span className="ml-1 text-[10.5px] text-muted-foreground">
                    — {i.url ? <a href={i.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-0.5 underline hover:text-foreground">{i.source}<ExternalLink className="h-2.5 w-2.5" /></a> : i.source}
                    {i.at && <>, <time title={new Date(i.at).toLocaleString()}>{fmtTimeAgo(i.at)}</time></>}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
