"use client";
import { useState } from "react";
import { Bot, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { Statement } from "@/lib/types";
import { send } from "@/lib/api";
import { fmtTimeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Tip } from "@/components/ui/tooltip";

export interface AnalysisData {
  id: string;
  createdAt: string;
  provider: string;
  model: string | null;
  status: "OK" | "FAILED" | "SKIPPED";
  error: string | null;
  trigger: string;
  sections: (Record<string, Statement[]> & { headline?: string }) | null;
}

const TITLES: [string, string][] = [
  ["whatItIs", "What the token is"],
  ["whyDiscussed", "Why people are discussing it"],
  ["marketActivity", "Current market activity"],
  ["socialMomentum", "Social momentum"],
  ["warningSigns", "Potential warning signs"],
  ["recentNews", "Important recent news"],
  ["recentChanges", "What has changed recently"],
  ["dataLimitations", "Data limitations"],
];
const KIND = {
  FACT: { cls: "bg-up/15 text-up", tip: "Directly from collected data (source shown)." },
  ESTIMATE: { cls: "bg-warn/15 text-warn", tip: "Derived or approximate value, such as a ratio or heuristic." },
  INTERPRETATION: { cls: "bg-info/15 text-info", tip: "Opinion or reading of the data. Not a fact and not advice." },
} as const;

export function AiAnalysisPanel({ analysis, ai, endpoint, onDone }: { analysis: AnalysisData | null; ai: { enabled: boolean; reason?: string; model: string | null }; endpoint: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await send(endpoint, "POST");
      toast.success("Analysis updated");
      onDone();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const isAi = analysis?.provider !== "rules";
  return (
    <div className="space-y-3 p-3">
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
        {analysis ? (
          <>
            <span className={cn("inline-flex items-center gap-1 rounded px-1.5 py-0.5", isAi ? "bg-info/15 text-info" : "bg-muted")}>
              {isAi ? <Bot className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
              {isAi ? `AI-generated${analysis.model ? ` (${analysis.model})` : ""}` : "Rule-based summary, not AI-generated"}
            </span>
            <span>{fmtTimeAgo(analysis.createdAt)} · {analysis.trigger}</span>
            {analysis.error && <span className="text-warn">{analysis.error}</span>}
          </>
        ) : (
          <span>No analysis yet.</span>
        )}
        <Button size="xs" variant="outline" className="ml-auto" onClick={run} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : <RefreshCw />} {analysis ? "Regenerate" : "Generate"}
        </Button>
      </div>
      {!ai.enabled && <div className="rounded border border-dashed px-2.5 py-1.5 text-[11px] text-muted-foreground">AI provider disabled ({ai.reason}). Summaries are produced by deterministic rules from the same facts.</div>}
      <div className="flex flex-wrap gap-2 text-[10px]">
        {(Object.keys(KIND) as (keyof typeof KIND)[]).map((k) => (
          <Tip key={k} content={KIND[k].tip}>
            <span className={cn("rounded px-1.5 py-0.5 font-medium", KIND[k].cls)}>{k}</span>
          </Tip>
        ))}
      </div>
      {analysis?.sections && (
        <>
          {analysis.sections.headline && <p className="text-[13px] font-medium">{analysis.sections.headline}</p>}
          <div className="grid gap-3 md:grid-cols-2">
            {TITLES.map(([key, title]) => {
              const items = (analysis.sections?.[key] as Statement[] | undefined) ?? [];
              if (!items.length) return null;
              return (
                <div key={key} className={cn("rounded-md border bg-panel-2/50 p-2.5", key === "warningSigns" && "border-warn/30")}>
                  <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{title}</div>
                  <ul className="space-y-1.5">
                    {items.map((s, i) => (
                      <li key={i} className="flex gap-2 text-[12.5px] leading-snug">
                        <Tip content={`${KIND[s.kind]?.tip ?? ""}${s.refs.length ? ` Refs: ${s.refs.join(", ")}` : ""}`}>
                          <span className={cn("mt-0.5 h-fit shrink-0 rounded px-1 text-[9px] font-semibold", KIND[s.kind]?.cls)}>{s.kind[0]}</span>
                        </Tip>
                        <span className="min-w-0 [overflow-wrap:anywhere]">{s.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </>
      )}
      <p className="text-[10.5px] text-muted-foreground">Analyses never predict prices or recommend trades. Facts are limited to the data shown on this page; interpretations can be wrong.</p>
    </div>
  );
}
