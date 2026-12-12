"use client";
import React from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useLiveToken, useWatchTokens } from "@/components/shell/LiveProvider";
import { fmtNum, fmtUsd } from "@/lib/format";
import type { Token } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Age, Change, ContractBadges, NA, Price, RiskBadge, SocialLinks, Sparkline, TokenIdentity, TrendBadge, tokenHref } from "./bits";
import { WatchButton } from "./WatchButton";

export type Column =
  | "price" | "change1h" | "change24h" | "change7d" | "mcap" | "fdv" | "liquidity" | "volume24h" | "volume1h"
  | "holders" | "age" | "discovered" | "risk" | "trend" | "spark" | "sinceDiscovery" | "initialLiquidity" | "txns"
  | "change5m" | "change15m" | "links" | "contract" | "launched";

const HEAD: Record<Column, { label: string; sort?: string; align?: "right" | "left" | "center"; className?: string }> = {
  price: { label: "Price", align: "right" },
  change5m: { label: "5m", sort: "priceChange5m", align: "right", className: "hidden lg:table-cell" },
  change15m: { label: "15m", sort: "priceChange15m", align: "right", className: "hidden lg:table-cell" },
  change1h: { label: "1h", sort: "priceChange1h", align: "right" },
  change24h: { label: "24h", sort: "priceChange24h", align: "right" },
  change7d: { label: "7d", sort: "priceChange7d", align: "right", className: "hidden xl:table-cell" },
  mcap: { label: "MCap", sort: "marketCap", align: "right" },
  fdv: { label: "FDV", sort: "fdv", align: "right", className: "hidden 2xl:table-cell" },
  liquidity: { label: "Liquidity", sort: "liquidityUsd", align: "right" },
  volume24h: { label: "Vol 24h", sort: "volume24h", align: "right" },
  volume1h: { label: "Vol 1h", align: "right", className: "hidden lg:table-cell" },
  holders: { label: "Holders", sort: "holders", align: "right", className: "hidden xl:table-cell" },
  age: { label: "Age", sort: "launchedAt", align: "right" },
  discovered: { label: "Found", sort: "discoveredAt", align: "right" },
  risk: { label: "Risk", sort: "riskScore", align: "center" },
  trend: { label: "Trend", sort: "trendScore", align: "center" },
  spark: { label: "24h chart", align: "center", className: "hidden md:table-cell" },
  sinceDiscovery: { label: "Since found", align: "right" },
  initialLiquidity: { label: "Initial liq.", align: "right", className: "hidden lg:table-cell" },
  txns: { label: "Buys/Sells 24h", align: "right", className: "hidden 2xl:table-cell" },
  links: { label: "Links", align: "center", className: "hidden xl:table-cell" },
  contract: { label: "Contract", align: "left", className: "hidden 2xl:table-cell" },
  launched: { label: "Launched", sort: "launchedAt", align: "right", className: "hidden md:table-cell" },
};

export const DEFAULT_COLUMNS: Column[] = ["price", "change1h", "change24h", "change7d", "mcap", "fdv", "liquidity", "volume24h", "holders", "age", "trend", "risk", "spark"];

export function TokenTable({ tokens, columns = DEFAULT_COLUMNS, sort, dir, onSort, extraColumn, rank }: { tokens: Token[]; columns?: Column[]; sort?: string; dir?: "asc" | "desc"; onSort?: (key: string) => void; extraColumn?: { label: string; render: (t: Token) => React.ReactNode }; rank?: boolean }) {
  useWatchTokens(tokens.map((t) => t.id));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-[12.5px]">
        <thead className="sticky top-0 z-10 bg-panel">
          <tr className="border-b text-[11px] uppercase tracking-wide text-muted-foreground">
            {rank && <th className="w-8 px-2 py-2 text-left font-medium">#</th>}
            <th className="px-3 py-2 text-left font-medium">Token</th>
            {columns.map((c) => {
              const h = HEAD[c];
              const active = sort && h.sort === sort;
              return (
                <th key={c} className={cn("px-2 py-2 font-medium", h.align === "right" ? "text-right" : h.align === "center" ? "text-center" : "text-left", h.className)}>
                  {h.sort && onSort ? (
                    <button className={cn("inline-flex items-center gap-0.5 uppercase hover:text-foreground", active && "text-foreground")} onClick={() => onSort(h.sort!)}>
                      {h.label}
                      {active && (dir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
                    </button>
                  ) : (
                    h.label
                  )}
                </th>
              );
            })}
            {extraColumn && <th className="px-2 py-2 text-right font-medium">{extraColumn.label}</th>}
            <th className="w-8" />
          </tr>
        </thead>
        <tbody>
          {tokens.map((t, i) => (
            <Row key={t.id} token={t} columns={columns} extraColumn={extraColumn} rank={rank ? i + 1 : undefined} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Row({ token, columns, extraColumn, rank }: { token: Token; columns: Column[]; extraColumn?: { label: string; render: (t: Token) => React.ReactNode }; rank?: number }) {
  const t = useLiveToken(token);
  const router = useRouter();
  const cell = (c: Column): React.ReactNode => {
    switch (c) {
      case "price": return <Price v={t.priceUsd} />;
      case "change5m": return <Change v={t.priceChange5m} />;
      case "change15m": return <Change v={t.priceChange15m} />;
      case "change1h": return <Change v={t.priceChange1h} />;
      case "change24h": return <Change v={t.priceChange24h} />;
      case "change7d": return <Change v={t.priceChange7d} />;
      case "mcap": return <span className="num">{fmtUsd(t.marketCap)}</span>;
      case "fdv": return <span className="num">{fmtUsd(t.fdv)}</span>;
      case "liquidity": return <span className="num">{fmtUsd(t.liquidityUsd)}</span>;
      case "volume24h": return <span className="num">{fmtUsd(t.volume24h)}</span>;
      case "volume1h": return <span className="num">{fmtUsd(t.volume1h)}</span>;
      case "holders": return <span className="num">{fmtNum(t.holders)}</span>;
      case "age": return <Age from={t.launchedAt} />;
      case "discovered": return <Age from={t.discoveredAt} />;
      case "risk": return <RiskBadge level={t.riskLevel} compact />;
      case "trend": return <TrendBadge score={t.trendScore} />;
      case "spark": return <Sparkline data={t.sparkline} />;
      case "sinceDiscovery": return <Change v={t.sinceDiscoveryPct} />;
      case "initialLiquidity": return <span className="num">{fmtUsd(t.initialLiquidity)}</span>;
      case "links": return t.websites.length + t.socials.length ? <SocialLinks websites={t.websites} socials={t.socials} className="justify-center" /> : <NA why="No website or social links in provider metadata." />;
      case "contract": return <ContractBadges t={t} />;
      case "launched": return t.launchedAt ? <span className="num text-[11px] text-muted-foreground" title={new Date(t.launchedAt).toLocaleString()}>{new Date(t.launchedAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span> : <NA why="No pool creation time reported." />;
      case "txns": return <span className="num text-muted-foreground"><span className="text-up">{fmtNum(t.buys24h)}</span>/<span className="text-down">{fmtNum(t.sells24h)}</span></span>;
    }
  };
  return (
    <tr className="cursor-pointer border-b border-border/60 transition-colors hover:bg-panel-2" onClick={() => router.push(tokenHref(t))}>
      {rank !== undefined && <td className="px-2 py-2 font-mono text-[11px] text-muted-foreground">{rank}</td>}
      <td className="px-3 py-2">
        <TokenIdentity t={t} size={26} />
      </td>
      {columns.map((c) => (
        <td key={c} className={cn("px-2 py-2", HEAD[c].align === "right" ? "text-right" : HEAD[c].align === "center" ? "text-center" : "text-left", HEAD[c].className)}>
          {cell(c)}
        </td>
      ))}
      {extraColumn && <td className="px-2 py-2 text-right">{extraColumn.render(t)}</td>}
      <td className="px-1">
        <WatchButton tokenId={t.id} />
      </td>
    </tr>
  );
}
