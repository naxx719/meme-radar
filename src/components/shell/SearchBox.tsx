"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Loader2 } from "lucide-react";
import { useApi } from "@/lib/api";
import type { Token } from "@/lib/types";
import { TokenIdentity, Price, Change, tokenHref } from "@/components/token/bits";
import { addressFamily } from "@/lib/address";
import { cn } from "@/lib/utils";

export function SearchBox({ className }: { className?: string }) {
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 200);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement))) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, []);

  const { data, isLoading } = useApi<{ items: Token[] }>(debounced ? `/api/tokens/search?q=${encodeURIComponent(debounced)}` : null, { refreshInterval: 0 });
  const items = data?.items ?? [];
  const isAddress = !!addressFamily(debounced);

  const go = (t: Token) => {
    setOpen(false);
    setQ("");
    router.push(tokenHref(t));
  };
  const scan = () => {
    setOpen(false);
    router.push(`/risk?address=${encodeURIComponent(debounced)}`);
  };

  return (
    <div ref={box} className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={input}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
          setIdx(0);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") setIdx((i) => Math.min(i + 1, items.length - 1));
          else if (e.key === "ArrowUp") setIdx((i) => Math.max(i - 1, 0));
          else if (e.key === "Enter") {
            if (items[idx]) go(items[idx]);
            else if (isAddress) scan();
          } else if (e.key === "Escape") setOpen(false);
        }}
        placeholder="Search name, $ticker or contract address"
        className="h-9 w-full rounded-md border bg-panel-2 pl-8 pr-14 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/60"
        aria-label="Search tokens"
      />
      <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border px-1.5 text-[10px] text-muted-foreground sm:block">⌘K</kbd>
      {open && debounced && (
        <div className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-lg border bg-popover shadow-2xl animate-fade-in">
          {isLoading && !data ? (
            <div className="flex items-center gap-2 p-3 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Searching…
            </div>
          ) : items.length ? (
            <ul className="max-h-96 overflow-y-auto py-1">
              {items.map((t, i) => (
                <li key={t.id}>
                  <button onMouseEnter={() => setIdx(i)} onClick={() => go(t)} className={cn("flex w-full items-center gap-3 px-3 py-2 text-left", i === idx && "bg-accent")}>
                    <TokenIdentity t={t} size={24} />
                    <div className="ml-auto text-right">
                      <Price v={t.priceUsd} className="text-xs" />
                      <Change v={t.priceChange24h} className="block text-[11px]" />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-3 text-xs text-muted-foreground">No tracked token matches “{debounced}”.</div>
          )}
          {isAddress && (
            <button onClick={scan} className="w-full border-t px-3 py-2 text-left text-xs text-primary hover:bg-accent">
              Look up & scan this contract address →
            </button>
          )}
        </div>
      )}
    </div>
  );
}
