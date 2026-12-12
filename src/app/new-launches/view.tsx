"use client";
import { useState } from "react";
import { LayoutGrid, List, SlidersHorizontal } from "lucide-react";
import { useApi, qs } from "@/lib/api";
import type { Token } from "@/lib/types";
import { fmtTimeAgo } from "@/lib/format";
import { PageHeader } from "@/components/shell/PageHeader";
import { ChainFilter, Pager, Segmented, useQueryState } from "@/components/common";
import { TokenTable } from "@/components/token/TokenTable";
import { TokenCard } from "@/components/token/TokenCard";
import { NativeSelect, Label, Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CardGridSkeleton, EmptyState, ErrorState, TableSkeleton } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { DiscoveryOverview, EstablishedTrending } from "./overview";

interface Resp {
  total: number;
  page: number;
  pageSize: number;
  items: (Token & { discoveries: { source: string; discoveredAt: string }[] })[];
}

const AGE = [
  { v: "1", l: "1 hour" },
  { v: "6", l: "6 hours" },
  { v: "24", l: "24 hours" },
  { v: "72", l: "3 days" },
  { v: "168", l: "7 days" },
];
const SORTS = [
  { v: "newest", l: "Newest launch" },
  { v: "discovered", l: "Recently discovered" },
  { v: "liquidity", l: "Liquidity" },
  { v: "volume", l: "Volume 24h" },
  { v: "mcap", l: "Market cap" },
  { v: "change", l: "24h change" },
  { v: "trend", l: "Trend score" },
];
const RISKS = ["LOW", "MODERATE", "HIGH", "INSUFFICIENT_DATA"] as const;
const RISK_SHORT: Record<string, string> = { LOW: "Low", MODERATE: "Moderate", HIGH: "High", INSUFFICIENT_DATA: "Insufficient data" };

export function View() {
  const [chain, setChain] = useQueryState("chain");
  const [age, setAge] = useQueryState("age", "24");
  const [sort, setSort] = useQueryState("sort", "newest");
  const [minLiq, setMinLiq] = useQueryState("minLiquidity");
  const [maxLiq, setMaxLiq] = useState("");
  const [minMcap, setMinMcap] = useState("");
  const [maxMcap, setMaxMcap] = useState("");
  const [minVol, setMinVol] = useState("");
  const [risk, setRisk] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"table" | "cards">("cards");
  const [showFilters, setShowFilters] = useState(true);

  const url = `/api/new-launches${qs({ chain, maxAgeHours: age, sort, minLiquidity: minLiq, maxLiquidity: maxLiq, minMcap, maxMcap, minVolume: minVol, risk: risk.join(","), page })}`;
  const { data, error, isLoading, mutate } = useApi<Resp>(url, { refreshInterval: 15000 });
  const reset = () => {
    setMinLiq("");
    setMaxLiq("");
    setMinMcap("");
    setMaxMcap("");
    setMinVol("");
    setRisk([]);
    setPage(1);
  };
  const num = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    set(e.target.value.replace(/[^0-9.]/g, ""));
    setPage(1);
  };

  return (
    <div>
      <PageHeader
        title="New Coin Discovery"
        description="Newly launched tokens found automatically on Solana, Ethereum, Base and BNB Chain by DexScreener, GeckoTerminal, Birdeye and social-cashtag discovery jobs. Every address is verified against DEX pair data and de-duplicated per chain. Established coins that are trending are listed separately below. New tokens carry the highest risk."
        actions={
          <>
            <ChainFilter value={chain} onChange={(v) => { setChain(v); setPage(1); }} />
            <Segmented value={view} onChange={setView} options={[{ value: "table", label: <List className="h-3.5 w-3.5" /> }, { value: "cards", label: <LayoutGrid className="h-3.5 w-3.5" /> }]} />
            <Button size="sm" variant="outline" onClick={() => setShowFilters((s) => !s)}>
              <SlidersHorizontal /> Filters
            </Button>
          </>
        }
      />
      <DiscoveryOverview chain={chain} />
      <h2 className="mb-2 mt-5 text-sm font-semibold">Newly launched</h2>
      {showFilters && (
        <div className="panel mb-4 grid grid-cols-2 gap-3 p-3 md:grid-cols-4 xl:grid-cols-8">
          <div>
            <Label>Max age</Label>
            <NativeSelect value={age} onChange={(e) => { setAge(e.target.value); setPage(1); }}>
              {AGE.map((a) => <option key={a.v} value={a.v}>{a.l}</option>)}
            </NativeSelect>
          </div>
          <div>
            <Label>Sort by</Label>
            <NativeSelect value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
              {SORTS.map((a) => <option key={a.v} value={a.v}>{a.l}</option>)}
            </NativeSelect>
          </div>
          <div>
            <Label>Min liquidity $</Label>
            <Input inputMode="decimal" placeholder="e.g. 5000" value={minLiq} onChange={num(setMinLiq)} />
          </div>
          <div>
            <Label>Max liquidity $</Label>
            <Input inputMode="decimal" placeholder="any" value={maxLiq} onChange={num(setMaxLiq)} />
          </div>
          <div>
            <Label>Min market cap $</Label>
            <Input inputMode="decimal" placeholder="any" value={minMcap} onChange={num(setMinMcap)} />
          </div>
          <div>
            <Label>Max market cap $</Label>
            <Input inputMode="decimal" placeholder="any" value={maxMcap} onChange={num(setMaxMcap)} />
          </div>
          <div>
            <Label>Min volume 24h $</Label>
            <Input inputMode="decimal" placeholder="any" value={minVol} onChange={num(setMinVol)} />
          </div>
          <div className="flex items-end">
            <Button variant="ghost" size="sm" onClick={reset} className="w-full">
              Reset filters
            </Button>
          </div>
          <div className="col-span-full flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-muted-foreground">Risk label:</span>
            {RISKS.map((r) => {
              const on = risk.includes(r);
              return (
                <button key={r} onClick={() => { setRisk((x) => (on ? x.filter((y) => y !== r) : [...x, r])); setPage(1); }} className={`rounded border px-2 py-0.5 text-[11px] ${on ? "border-primary/60 bg-primary/10 text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                  {RISK_SHORT[r]}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div className="mb-2 flex items-center gap-2 text-[11px] text-muted-foreground">
        {data && <span>{data.total.toLocaleString()} tokens match</span>}
        <span>· refreshes every 15s</span>
      </div>
      {error && !data ? (
        <div className="panel"><ErrorState error={error} retry={() => mutate()} /></div>
      ) : isLoading && !data ? (
        view === "table" ? <div className="panel"><TableSkeleton rows={12} /></div> : <CardGridSkeleton n={9} />
      ) : !data?.items.length ? (
        <div className="panel">
          <EmptyState title="No launches match these filters" description="Widen the age window or relax the filters. If nothing appears at all, check that the discovery jobs are running (Settings → Jobs)." />
        </div>
      ) : view === "table" ? (
        <div className="panel overflow-hidden">
          <TokenTable
            tokens={data.items}
            columns={["price", "change5m", "change1h", "change24h", "mcap", "liquidity", "initialLiquidity", "volume24h", "txns", "launched", "age", "links", "trend", "risk", "spark"]}
            extraColumn={{
              label: "Found via",
              render: (t) => (
                <div className="flex flex-wrap justify-end gap-1">
                  {[...new Set((t.discoveries as { source: string }[]).map((d) => d.source.split(":")[0]))].slice(0, 3).map((s) => (
                    <Badge key={s} className="text-[10px]">{s}</Badge>
                  ))}
                </div>
              ),
            }}
          />
          <Pager page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {data.items.map((t) => (
              <TokenCard key={t.id} token={t} extra={<span className="text-[10px] text-muted-foreground">First seen {fmtTimeAgo(t.discoveredAt)} via {t.discoverySource}</span>} />
            ))}
          </div>
          <div className="panel mt-3"><Pager page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} /></div>
        </>
      )}
      <EstablishedTrending chain={chain} />
    </div>
  );
}
