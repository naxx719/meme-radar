"use client";
import { AlertOctagon, AlertTriangle, CheckCircle2, CircleHelp, Info, MinusCircle } from "lucide-react";
import type { RiskFactor, RiskLevel } from "@/lib/types";
import { RISK_LABELS } from "@/lib/labels";
import { fmtTimeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { RiskBadge } from "@/components/token/bits";

export interface RiskData {
  level: RiskLevel;
  score: number;
  coverage: number;
  factors: RiskFactor[];
  checks: { group: string; hasData: boolean; sources: string[] }[];
  summary?: string | null;
  createdAt: string;
  engineVersion: string;
}

const SEV: Record<RiskFactor["severity"], { icon: React.ElementType; cls: string; label: string }> = {
  critical: { icon: AlertOctagon, cls: "text-down", label: "Critical" },
  high: { icon: AlertTriangle, cls: "text-down", label: "High" },
  medium: { icon: AlertTriangle, cls: "text-warn", label: "Medium" },
  low: { icon: Info, cls: "text-info", label: "Low" },
  info: { icon: Info, cls: "text-muted-foreground", label: "Info" },
};
const GROUP: Record<string, string> = {
  market: "Market & liquidity",
  liquidity_history: "Liquidity history",
  contract_security: "Contract security",
  holders: "Holder distribution",
  social: "Social signals",
  identity: "Impersonation check",
};
const EXPLAIN: Record<RiskLevel, string> = {
  HIGH: "One or more serious warning signs were detected. Read each factor below and verify it independently.",
  MODERATE: "Some warning signs were detected. They are not proof of a scam, but deserve careful review.",
  LOW: "No major warning signs were detected in the data we could check. This is not a guarantee of safety: new risks can appear at any time and some risks cannot be detected automatically.",
  INSUFFICIENT_DATA: "Not enough data was available to assess this token. Missing data is not evidence of safety or of danger.",
};

export function RiskPanel({ risk }: { risk: RiskData | null }) {
  if (!risk) return <div className="p-4 text-xs text-muted-foreground">Not assessed yet. The risk job runs every few minutes, or use Refresh above.</div>;
  const order = ["critical", "high", "medium", "low", "info"];
  const factors = [...risk.factors].sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity));
  return (
    <div className="space-y-3 p-3">
      <div className="flex flex-wrap items-center gap-3">
        <RiskBadge level={risk.level} className="px-2.5 py-1 text-xs" />
        <span className="num text-xs text-muted-foreground">
          score {risk.score}/100 · coverage {Math.round(risk.coverage * 100)}% · {fmtTimeAgo(risk.createdAt)}
        </span>
      </div>
      <p className="text-[12.5px] text-foreground/85">
        <strong>{RISK_LABELS[risk.level]}.</strong> {EXPLAIN[risk.level]}
      </p>
      {risk.summary && <p className="text-[12px] text-muted-foreground">{risk.summary}</p>}
      {factors.length ? (
        <ul className="space-y-2">
          {factors.map((f) => {
            const s = SEV[f.severity];
            return (
              <li key={f.code} className="rounded-md border bg-panel-2/60 p-2.5">
                <div className="flex items-start gap-2">
                  <s.icon className={cn("mt-0.5 h-4 w-4 shrink-0", s.cls)} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[12.5px] font-medium">
                      {f.title}
                      <span className={cn("text-[10px] uppercase tracking-wide", s.cls)}>{s.label}</span>
                    </div>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">{f.detail}</p>
                    <div className="mt-1 text-[10px] text-muted-foreground/80">Source: {f.source}</div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="text-xs text-muted-foreground">No warning factors were triggered by the checks that ran.</div>
      )}
      <div>
        <div className="mb-1 text-[11px] font-medium text-muted-foreground">Checks performed</div>
        <ul className="grid gap-1">
          {risk.checks.map((c) => (
            <li key={c.group} className="flex items-center gap-1.5 text-[11px]">
              {c.hasData ? <CheckCircle2 className="h-3.5 w-3.5 text-up" /> : <MinusCircle className="h-3.5 w-3.5 text-muted-foreground" />}
              <span className={c.hasData ? "" : "text-muted-foreground"}>{GROUP[c.group] ?? c.group}</span>
              <span className="truncate text-muted-foreground">{c.hasData ? `(${c.sources.join(", ")})` : "(no data)"}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="flex items-start gap-1.5 text-[10.5px] text-muted-foreground">
        <CircleHelp className="mt-px h-3 w-3 shrink-0" /> Engine {risk.engineVersion}. Third-party security scores are inputs, never a verdict. Always verify the contract yourself.
      </p>
    </div>
  );
}
