"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { useApi, send } from "@/lib/api";
import { fmtTimeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { tokenHref } from "@/components/token/bits";

interface N {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  token: { id: string; symbol: string; chainId: string; address: string } | null;
}

export function NotificationBell() {
  const { data, mutate } = useApi<{ items: N[]; unread: number }>("/api/notifications", { refreshInterval: 60000 });
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("mousedown", h);
    return () => window.removeEventListener("mousedown", h);
  }, []);
  const unread = data?.unread ?? 0;
  const markAll = async () => {
    await send("/api/notifications", "POST", { all: true });
    mutate();
  };
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} className="relative grid h-9 w-9 place-items-center rounded-md border bg-panel-2 text-muted-foreground hover:text-foreground" aria-label={`Notifications (${unread} unread)`}>
        <Bell className="h-4 w-4" />
        {unread > 0 && <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">{unread > 99 ? "99+" : unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-50 w-80 overflow-hidden rounded-lg border bg-popover shadow-2xl animate-fade-in">
          <div className="flex items-center justify-between border-b px-3 py-2">
            <span className="text-xs font-medium">Alerts</span>
            <button onClick={markAll} disabled={!unread} className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground disabled:opacity-40">
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </button>
          </div>
          <ul className="max-h-96 overflow-y-auto">
            {(data?.items ?? []).slice(0, 20).map((n) => (
              <li key={n.id} className={cn("border-b px-3 py-2 last:border-0", !n.readAt && "bg-primary/5")}>
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-medium">{n.title}</div>
                  <span className="shrink-0 text-[10px] text-muted-foreground">{fmtTimeAgo(n.createdAt)}</span>
                </div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">{n.body}</div>
                {n.token && (
                  <Link href={tokenHref(n.token)} onClick={() => setOpen(false)} className="mt-1 inline-block text-[11px] text-primary hover:underline">
                    View ${n.token.symbol} →
                  </Link>
                )}
              </li>
            ))}
            {!data?.items.length && <li className="p-4 text-center text-xs text-muted-foreground">No alerts yet. Create rules on the Watchlist page.</li>}
          </ul>
          <Link href="/watchlist?tab=notifications" onClick={() => setOpen(false)} className="block border-t px-3 py-2 text-center text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground">
            Manage alerts
          </Link>
        </div>
      )}
    </div>
  );
}
