"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Loader2, ScanSearch, ShieldAlert } from "lucide-react";
import { useApi, qs, send } from "@/lib/api";
import type { Token } from "@/lib/types";
import { CHAINS } from "@/lib/chains";
import { addressFamily } from "@/lib/address";
import { RISK_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/shell/PageHeader";
import { ChainFilter, Pager, useMeta, useQueryState } from "@/components/common";
import { TokenTable } from "@/components/token/TokenTable";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/states";
import { tokenHref } from "@/components/token/bits";

interface Resp {
  counts: Record<string, number>;
  total: number;
  page: number;
  pageSize: number;
  items: (Token & { topFactors: { severity: string; title: string }[]; riskCoverage: number | null })[];
}

const LEVELS = [
  { v: "HIGH", cls: "text-down border-down/40" },
  { v: "MODERATE", cls: "text-warn border-warn/40" },
  { v: "LOW", cls: "text-up border-up/40" },
  { v: "INSUFFICIENT_DATA", cls: "text-muted-foreground" },
] as const;

export function View() {
  const [chain, setChain] = useQueryState("chain");
  const [level, setLevel] = useQueryState("level");
  const [page, setPage] = useState(1);
  const { data, error, isLoading, mutate } = useApi<Resp>(`/api/risk${qs({ chain, level, page })}`);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Risk Scanner"
        description="Paste any contract address to verify it on DEX data and run the risk engine: liquidity, contract permissions (mint, freeze, blacklist, proxy, taxes, honeypot simulation where supported), holder concentration, social spam and impersonation of well-known tokens. Labels describe detected risk only. None of them means safe."
        actions={<ChainFilter value={chain} onChange={(v) => { setChain(v); setPage(1); }} />}
      />
      <Scanner />
      <div className="flex flex-wrap gap-2">
        <button onClick={() => { setLevel(""); setPage(1); }} className={cn("rounded-md border px-3 py-1.5 text-xs", !level ? "bg-accent text-foreground" : "text-muted-foreground")}>
          All assessed <span className="num ml-1">{data ? Object.entries(data.counts).filter(([k]) => k !== "UNASSESSED").reduce((s, [, v]) => s + v, 0) : ""}</span>
        </button>
        {LEVELS.map((l) => (
          <button key={l.v} onClick={() => { setLevel(l.v); setPage(1); }} className={cn("rounded-md border px-3 py-1.5 text-xs", l.cls, level === l.v && "bg-accent")}>
            {RISK_LABELS[l.v]} <span className="num ml-1">{data?.counts[l.v] ?? 0}</span>
          </button>
        ))}
      </div>
      <div className="panel overflow-hidden">
        {error && !data ? (
          <ErrorState error={error} retry={() => mutate()} />
        ) : isLoading && !data ? (
          <TableSkeleton />
        ) : !data?.items.length ? (
          <EmptyState icon={ShieldAlert} title="No assessed tokens" description="Risk assessments run every two minutes for tokens with market data." />
        ) : (
          <>
            <TokenTable
              tokens={data.items}
              columns={["price", "change24h", "mcap", "liquidity", "volume24h", "age", "risk"]}
              extraColumn={{
                label: "Top warnings",
                render: (t) => {
                  const f = t.topFactors as { severity: string; title: string }[];
                  return f.length ? (
                    <ul className="max-w-[320px] space-y-0.5 text-left text-[11px]">
                      {f.map((x) => (
                        <li key={x.title} className={cn("truncate", x.severity === "critical" || x.severity === "high" ? "text-down" : x.severity === "medium" ? "text-warn" : "text-muted-foreground")}>
                          • {x.title}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-[11px] text-muted-foreground">No factors triggered{t.riskCoverage != null ? ` · ${Math.round((t.riskCoverage as number) * 100)}% coverage` : ""}</span>
                  );
                },
              }}
            />
            <Pager page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
          </>
        )}
      </div>
    </div>
  );
}

function Scanner() {
  const router = useRouter();
  const { data: meta } = useMeta();
  const params = useSearchParams();
  const [address, setAddress] = useState(() => params.get("address") ?? "");
  const [chainId, setChainId] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const fam = addressFamily(address.trim());
  const chains = CHAINS.filter((c) => (meta?.chains ?? []).includes(c.id) && (fam === "solana" ? !c.isEvm : fam === "evm" ? c.isEvm : true));
  const scan = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!fam) return setErr("Enter a valid EVM (0x…) or Solana address.");
    setBusy(true);
    try {
      const r = await send<{ token: Token }>("/api/risk/scan", "POST", { address: address.trim(), chainId: chainId || undefined });
      router.push(tokenHref(r.token));
    } catch (e2) {
      setErr((e2 as Error).message);
      setBusy(false);
    }
  };
  return (
    <form onSubmit={scan} className="panel flex flex-col gap-3 p-4">
      <div className="flex items-center gap-2 text-sm font-medium">
        <ScanSearch className="h-4 w-4 text-primary" /> Scan a contract
      </div>
      <div className="flex flex-col gap-2 md:flex-row">
        <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Token contract address (0x… or Solana mint)" className="font-mono md:flex-1" spellCheck={false} autoComplete="off" />
        <NativeSelect value={chainId} onChange={(e) => setChainId(e.target.value)} className="md:w-44">
          <option value="">{fam === "evm" ? "Auto-detect EVM chain" : "Auto-detect chain"}</option>
          {chains.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </NativeSelect>
        <Button type="submit" disabled={busy || !address.trim()}>
          {busy ? <Loader2 className="animate-spin" /> : <ScanSearch />} {busy ? "Scanning…" : "Scan"}
        </Button>
      </div>
      {err && (
        <div className="flex items-start gap-2 text-xs text-down">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {err}
        </div>
      )}
      <p className="text-[11px] text-muted-foreground">
        The address is verified against DexScreener pair data before it is tracked. Scans query public security APIs (GoPlus, RugCheck, Honeypot.is) and can take up to a minute. Read-only: nothing is signed or sent on-chain. See <Link href="/settings" className="text-primary hover:underline">Settings</Link> for provider status.
      </p>
    </form>
  );
}
