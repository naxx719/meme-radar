"use client";
import { useEffect, useState } from "react";
import { LayoutGrid, List, Search } from "lucide-react";
import { useApi, qs } from "@/lib/api";
import type { Token } from "@/lib/types";
import { PageHeader } from "@/components/shell/PageHeader";
import { ChainFilter, Pager, Segmented, useQueryState } from "@/components/common";
import { TokenTable } from "@/components/token/TokenTable";
import { TokenCard } from "@/components/token/TokenCard";
import { Input, NativeSelect } from "@/components/ui/input";
import { CardGridSkeleton, EmptyState, ErrorState, TableSkeleton } from "@/components/states";
import { RISK_LABELS } from "@/lib/labels";

interface Resp { total: number; page: number; pageSize: number; items: Token[] }

export function View() {
  const [chain, setChain] = useQueryState("chain");
  const [sort, setSort] = useQueryState("sort", "volume24h");
  const [dir, setDir] = useState<"asc" | "desc">("desc");
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [minLiq, setMinLiq] = useState("");
  const [risk, setRisk] = useState("");
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"table" | "cards">("table");
  useEffect(() => {
    const t = setTimeout(() => { setTerm(q.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [q]);
  const { data, error, isLoading, mutate } = useApi<Resp>(`/api/tokens${qs({ chain, sort, dir, q: term, minLiquidity: minLiq, risk, page })}`);
  const onSort = (k: string) => {
    if (k === sort) setDir((d) => (d === "desc" ? "asc" : "desc"));
    else { setSort(k); setDir("desc"); }
    setPage(1);
  };
  return (
    <div className="space-y-3">
      <PageHeader
        title="Token Explorer"
        description="Every tracked token, with sortable market data. Click a column header to sort."
        actions={
          <>
            <ChainFilter value={chain} onChange={(v) => { setChain(v); setPage(1); }} />
            <Segmented value={view} onChange={setView} options={[{ value: "table", label: <List className="h-3.5 w-3.5" /> }, { value: "cards", label: <LayoutGrid className="h-3.5 w-3.5" /> }]} />
          </>
        }
      />
      <div className="flex flex-wrap gap-2">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by name, ticker or address" className="pl-8" />
        </div>
        <NativeSelect value={minLiq} onChange={(e) => { setMinLiq(e.target.value); setPage(1); }} className="w-44">
          <option value="">Any liquidity</option>
          <option value="1000">≥ $1k liquidity</option>
          <option value="10000">≥ $10k liquidity</option>
          <option value="100000">≥ $100k liquidity</option>
          <option value="1000000">≥ $1M liquidity</option>
        </NativeSelect>
        <NativeSelect value={risk} onChange={(e) => { setRisk(e.target.value); setPage(1); }} className="w-52">
          <option value="">Any risk label</option>
          {Object.entries(RISK_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </NativeSelect>
        {view === "cards" && (
          <NativeSelect value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} className="w-44">
            {[["volume24h", "Volume 24h"], ["liquidityUsd", "Liquidity"], ["marketCap", "Market cap"], ["priceChange24h", "24h change"], ["trendScore", "Trend score"], ["discoveredAt", "Recently found"], ["launchedAt", "Newest"]].map(([v, l]) => <option key={v} value={v}>Sort: {l}</option>)}
          </NativeSelect>
        )}
      </div>
      {error && !data ? (
        <div className="panel"><ErrorState error={error} retry={() => mutate()} /></div>
      ) : isLoading && !data ? (
        view === "table" ? <div className="panel"><TableSkeleton rows={14} /></div> : <CardGridSkeleton n={9} />
      ) : !data?.items.length ? (
        <div className="panel"><EmptyState title={term ? `No token matches “${term}”` : "No tokens tracked yet"} description={term ? "Try a contract address in the Risk Scanner to start tracking a token." : "Start the worker to begin discovery."} /></div>
      ) : view === "table" ? (
        <div className="panel overflow-hidden">
          <TokenTable tokens={data.items} sort={sort} dir={dir} onSort={onSort} rank />
          <Pager page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{data.items.map((t) => <TokenCard key={t.id} token={t} />)}</div>
          <div className="panel"><Pager page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} /></div>
        </>
      )}
    </div>
  );
}
