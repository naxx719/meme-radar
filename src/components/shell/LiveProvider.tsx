"use client";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { mutate } from "swr";

type Tick = { id: string; priceUsd: number | null; priceChange1h: number | null; priceChange24h: number | null; marketCap: number | null; fdv: number | null; liquidityUsd: number | null; volume24h: number | null; holders: number | null; lastMarketUpdateAt: string | null };

interface LiveCtx {
  ticks: Map<string, Tick>;
  connected: boolean;
  watch: (ids: string[]) => () => void;
}
const Ctx = createContext<LiveCtx>({ ticks: new Map(), connected: false, watch: () => () => {} });

/**
 * One EventSource per tab. Components register the token ids they display; the stream is
 * re-opened (debounced) when the set changes. Notifications become toasts.
 */
export function LiveProvider({ children }: { children: React.ReactNode }) {
  const [ticks, setTicks] = useState<Map<string, Tick>>(new Map());
  const [connected, setConnected] = useState(false);
  const counts = useRef(new Map<string, number>());
  const [key, setKey] = useState("");
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const recompute = useCallback(() => {
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => setKey([...counts.current.keys()].sort().slice(0, 200).join(",")), 600);
  }, []);

  const watch = useCallback(
    (ids: string[]) => {
      for (const id of ids) counts.current.set(id, (counts.current.get(id) ?? 0) + 1);
      recompute();
      return () => {
        for (const id of ids) {
          const n = (counts.current.get(id) ?? 1) - 1;
          if (n <= 0) counts.current.delete(id);
          else counts.current.set(id, n);
        }
        recompute();
      };
    },
    [recompute],
  );

  // Keep background jobs moving while someone is looking (see /api/tick). Only while visible.
  useEffect(() => {
    let stopped = false;
    const tick = () => {
      if (stopped || document.visibilityState !== "visible") return;
      fetch("/api/tick", { method: "POST" }).catch(() => {});
    };
    const first = setTimeout(tick, 3000);
    const t = setInterval(tick, 60_000);
    return () => {
      stopped = true;
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);

  useEffect(() => {
    const es = new EventSource(`/api/stream?tokens=${encodeURIComponent(key)}`);
    es.addEventListener("hello", () => setConnected(true));
    es.addEventListener("tick", (e) => {
      const list = JSON.parse((e as MessageEvent).data) as Tick[];
      setTicks((prev) => {
        const next = new Map(prev);
        for (const t of list) next.set(t.id, t);
        return next;
      });
    });
    es.addEventListener("notification", (e) => {
      const list = JSON.parse((e as MessageEvent).data) as { id: string; title: string; body: string }[];
      for (const n of list.slice(-3)) toast(n.title, { description: n.body });
      mutate("/api/notifications");
    });
    // The server closes the stream periodically; EventSource reconnects (CONNECTING), so only CLOSED means offline.
    es.onerror = () => {
      if (es.readyState === EventSource.CLOSED) setConnected(false);
    };
    return () => es.close();
  }, [key]);

  return <Ctx.Provider value={{ ticks, connected, watch }}>{children}</Ctx.Provider>;
}

export const useLive = () => useContext(Ctx);

/** Register ids for live updates while mounted. */
export function useWatchTokens(ids: string[]) {
  const { watch } = useLive();
  const k = ids.join(",");
  useEffect(() => (k ? watch(k.split(",")) : undefined), [k, watch]);
}

/** Merge latest live tick into a token object. */
export function useLiveToken<T extends { id: string }>(t: T): T {
  const { ticks } = useLive();
  const tick = ticks.get(t.id);
  if (!tick) return t;
  const merged = { ...t } as Record<string, unknown>;
  for (const [k, v] of Object.entries(tick)) if (v !== null && v !== undefined) merged[k] = v;
  return merged as T;
}
