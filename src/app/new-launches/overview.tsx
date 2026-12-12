"use client";
import Link from "next/link";
import { Landmark } from "lucide-react";
import { useApi, qs } from "@/lib/api";
import type { Token } from "@/lib/types";
import { fmtNum, fmtTimeAgo, fmtUsd } from "@/lib/format";
import { getChain } from "@/lib/chains";
import { Panel } from "@/components/common";
import { TokenCard } from "@/components/token/TokenCard";
import { ChainBadge } from "@/components/token/bits";
import { CardGridSkeleton, ErrorState } from "@/components/states";

interface Overview {
  chains: { chainId: string; launched24h: number; volume24h: number | null; liquidity: number | null }[];
  established: Token[];
  discoveryRuns: { job: string; finishedAt: string }[];
}

const useOverview = (chain: string | null) => useApi<Overview>(`/api/discovery${qs({ chain })}`, { refreshInterval: 30000 });

/** Per-chain launch counts for the last 24h. */
export function DiscoveryOverview({ chain }: { chain: string | null }) {
  const { data, error, mutate } = useOverview(chain);
  const lastRun = data?.discoveryRuns.map((r) => r.finishedAt).sort().at(-1) ?? null;
  if (error && !data) return <div className="panel"><ErrorState error={error} retry={() => mutate()} /></div>;
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {(data?.chains ?? []).map((c) => (
          <Link key={c.chainId} href={`/new-launches?chain=${c.chainId}`} className="panel block p-3 transition-colors hover:border-primary/40">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">{getChain(c.chainId)?.name ?? c.chainId}</span>
              <ChainBadge chainId={c.chainId} />
            </div>
            <div className="num mt-1 text-xl font-semibold">{fmtNum(c.launched24h)}</div>
            <div className="text-[10.5px] text-muted-foreground">
              launched in 24h · vol {fmtUsd(c.volume24h)} · liq {fmtUsd(c.liquidity)}
            </div>
          </Link>
        ))}
        {!data && [0, 1, 2, 3].map((i) => <div key={i} className="panel h-[86px] animate-pulse" />)}
      </div>
      <div className="text-[11px] text-muted-foreground">Discovery jobs last completed {fmtTimeAgo(lastRun)}. Counts include tokens whose pool was created, or that were first seen, in the last 24 hours.</div>
    </div>
  );
}

/** Established coins that are trending, kept apart from new launches. */
export function EstablishedTrending({ chain }: { chain: string | null }) {
  const { data } = useOverview(chain);
  return (
    <div className="mt-6">
      <Panel
        title="Established coins trending now"
        icon={Landmark}
        info="Launched at least 7 days ago, with ≥$50k liquidity and ≥$25k 24h volume, ranked by Trend Score then volume. Kept separate so new launches are never mixed with established coins."
        bodyClassName="p-3"
      >
        {!data ? (
          <CardGridSkeleton n={4} />
        ) : data.established.length ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {data.established.slice(0, 8).map((t) => (
              <TokenCard key={t.id} token={t} />
            ))}
          </div>
        ) : (
          <div className="py-6 text-center text-xs text-muted-foreground">No established coin currently meets the liquidity, volume and freshness thresholds.</div>
        )}
      </Panel>
    </div>
  );
}
