"use client";
import React from "react";
import Link from "next/link";
import { AlertTriangle, Inbox, RefreshCw, Satellite } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { fmtTimeAgo } from "@/lib/format";
import type { SourceStatus } from "@/lib/types";
import { Tip } from "@/components/ui/tooltip";

export function EmptyState({ title, description, action, icon: Icon = Inbox, className }: { title: string; description?: React.ReactNode; action?: React.ReactNode; icon?: React.ElementType; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-2 px-6 py-12 text-center", className)}>
      <div className="rounded-full border bg-panel-2 p-3 text-muted-foreground">
        <Icon className="h-5 w-5" />
      </div>
      <div className="text-sm font-medium">{title}</div>
      {description && <div className="max-w-md text-xs text-muted-foreground">{description}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, retry, className }: { error: unknown; retry?: () => void; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-2 px-6 py-10 text-center", className)}>
      <AlertTriangle className="h-5 w-5 text-down" />
      <div className="text-sm font-medium">Could not load this data</div>
      <div className="max-w-md text-xs text-muted-foreground">{(error as Error)?.message ?? "Unknown error"}</div>
      {retry && (
        <Button size="sm" variant="secondary" onClick={retry} className="mt-1">
          <RefreshCw /> Retry
        </Button>
      )}
    </div>
  );
}

export function TableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="space-y-px p-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-2 py-2">
          <Skeleton className="h-7 w-7 rounded-full" />
          <Skeleton className="h-3 w-28" />
          <div className="flex-1" />
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-3 w-20" />
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({ n = 6 }: { n?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="rounded-lg border bg-panel p-3">
          <div className="flex gap-2">
            <Skeleton className="h-7 w-7 rounded-full" />
            <div className="space-y-1.5">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-2.5 w-28" />
            </div>
          </div>
          <Skeleton className="mt-4 h-5 w-24" />
          <div className="mt-4 grid grid-cols-3 gap-2">
            {Array.from({ length: 6 }).map((__, j) => (
              <Skeleton key={j} className="h-6" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Shown when the database is empty: explains how data arrives instead of inventing it. */
export function NoDataYet({ what = "tokens" }: { what?: string }) {
  return (
    <EmptyState
      icon={Satellite}
      title={`No ${what} collected yet`}
      description={
        <>
          Data appears once the background worker has run. Start it with <code className="rounded bg-muted px-1">npm run worker</code>, or run a job from{" "}
          <Link href="/settings" className="text-primary hover:underline">
            Settings
          </Link>
          . If providers are unreachable, sources show as failing there; nothing is fabricated.
        </>
      }
    />
  );
}

export function SourcePill({ s }: { s: SourceStatus }) {
  const color = s.state === "ok" ? "bg-up" : s.state === "degraded" ? "bg-warn" : s.state === "failing" ? "bg-down" : "bg-muted-foreground/40";
  return (
    <Tip
      content={
        <div className="space-y-0.5">
          <div className="font-medium">{s.label}</div>
          <div>State: {s.state.replace("_", " ")}</div>
          <div>Last success: {fmtTimeAgo(s.lastSuccessAt)}</div>
          {s.lastError && s.state !== "ok" && <div className="text-down">{s.lastError.slice(0, 160)}</div>}
        </div>
      }
    >
      <span className="inline-flex items-center gap-1.5 rounded border bg-panel-2 px-2 py-0.5 text-[11px] text-muted-foreground">
        <span className={cn("h-1.5 w-1.5 rounded-full", color, s.state === "ok" && "animate-pulse2")} />
        {s.label}
      </span>
    </Tip>
  );
}
