"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Activity, Bot, Radar, ShieldBan, Wallet } from "lucide-react";
import { useApi } from "@/lib/api";
import { fmtPct, fmtPrice, fmtTimeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/shell/PageHeader";
import { Panel } from "@/components/common";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/states";
import { DecisionItem, Kpi, Table, TokenCell, type Resp } from "../paper/view";

const usd2 = (v: number) => `${v < 0 ? "−" : ""}$${Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Live view of the autonomous paper-trading agent. Same data as /paper, refreshed every 15 s. */
export function View() {
  const { data, error, mutate } = useApi<Resp>("/api/paper", { refreshInterval: 15000 });
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(i);
  }, []);
  const run = data?.agentRuns?.[0];
  const current = data?.strategies.filter((s) => !s.retired) ?? [];
  const all = data?.strategies ?? [];
  const realized = all.reduce((a, s) => a + s.stats.realizedPnl, 0);
  const unrealized = all.reduce((a, s) => a + s.stats.unrealizedPnl, 0);
  const closed = all.reduce((a, s) => a + s.stats.closedTrades, 0);
  const wins = all.reduce((a, s) => a + s.stats.wins, 0);
  const lastAt = run?.finishedAt ?? run?.startedAt ?? null;
  const minutesAgo = lastAt ? (now - new Date(lastAt).getTime()) / 60000 : null;
  const status = !run ? { label: "Not started", tone: "text-muted-foreground" } : run.status === "error" ? { label: "Last run failed", tone: "text-down" } : run.status === "running" ? { label: "Scanning now", tone: "text-primary" } : minutesAgo !== null && minutesAgo > 30 ? { label: "Idle: scheduler has not run recently", tone: "text-warn" } : { label: "Active", tone: "text-up" };

  // Aggregate why candidates were rejected in the last run (first failed rule per candidate, all strategies).
  const rejections: Record<string, number> = {};
  for (const st of Object.values(run?.summary ?? {})) for (const [k, v] of Object.entries(st.rejections)) rejections[k] = (rejections[k] ?? 0) + v;
  const topRejections = Object.entries(rejections).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const rejTotal = topRejections.reduce((a, [, v]) => a + v, 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="AI Trading Terminal"
        description="The autonomous paper-trading agent at work: what it scanned, what it bought and sold, and why it skipped everything else. Real-time market data, virtual money only."
      />
      <div className="flex items-start gap-2 rounded-md border border-warn/30 bg-warn/5 px-3 py-2 text-[11.5px] text-warn">
        <ShieldBan className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>Simulation only: no wallet, no private keys, no signing and no real orders. Fills include simulated fees and liquidity-based slippage. Simulated results are not a prediction of real returns.</span>
      </div>

      {error && !data ? (
        <div className="panel"><ErrorState error={error} retry={() => mutate()} /></div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Kpi label="Agent status" value={<span className={cn("text-base", status.tone)}>{status.label}</span>} sub={lastAt ? `last run ${fmtTimeAgo(lastAt)}` : "waiting for the scheduler"} />
            <Kpi label="Scanned last run" value={run ? String(run.scanned) : "…"} sub={run ? `${run.eligible} passed the reliability gate` : undefined} />
            <Kpi label="Unrealised P&L" value={data ? <span className={unrealized >= 0 ? "text-up" : "text-down"}>{usd2(unrealized)}</span> : "…"} sub={data ? `${data.positions.length} open positions` : undefined} />
            <Kpi label="Realised P&L" value={data ? <span className={realized >= 0 ? "text-up" : "text-down"}>{usd2(realized)}</span> : "…"} />
            <Kpi label="Win rate" value={closed ? `${((wins / closed) * 100).toFixed(0)}%` : "n/a"} sub={`${wins}/${closed} closed trades`} />
            <Kpi label="Total simulated trades" value={data ? String(data.trades.length >= 100 ? "100+" : data.trades.length) : "…"} sub={data ? `${current.length} strategies active` : undefined} />
          </div>

          <div className="grid min-w-0 gap-4 xl:grid-cols-3 [&>*]:min-w-0">
            <Panel title="Live activity feed" icon={Activity} className="xl:col-span-2" info="Every simulated buy, sell, daily-loss halt and a sample of near-miss skips, newest first. Refreshes every 15 seconds.">
              {!data ? <TableSkeleton rows={8} /> : data.decisions.length ? (
                <ul className="max-h-[720px] divide-y divide-border/60 overflow-y-auto">
                  {data.decisions.map((d) => <DecisionItem key={d.id} d={d} />)}
                </ul>
              ) : (
                <EmptyState title="No agent activity yet" description="The agent runs on every scheduler pass. Activity appears once fresh market data is available." />
              )}
            </Panel>

            <div className="space-y-4">
              <Panel title="Scanner: last run" icon={Radar} info="Why candidates did not qualify, counted by the first rule each failed across all strategies. Most tokens should fail: the agent buys only when data is reliable and every rule passes.">
                {!data ? <TableSkeleton rows={4} /> : !run ? <EmptyState title="No agent run yet" description="The agent runs on the next scheduler pass with fresh market data." /> : (
                  <div className="space-y-3 p-3 text-[12px]">
                    {run.error && <p className="rounded border border-down/30 bg-down/5 px-2 py-1 text-down">{run.error}</p>}
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div><div className="num text-lg font-semibold">{run.entries}</div><div className="text-[10.5px] text-muted-foreground">buys</div></div>
                      <div><div className="num text-lg font-semibold">{run.exits}</div><div className="text-[10.5px] text-muted-foreground">sells</div></div>
                      <div><div className="num text-lg font-semibold">{run.skipped}</div><div className="text-[10.5px] text-muted-foreground">skips</div></div>
                    </div>
                    {topRejections.length > 0 && (
                      <div>
                        <div className="mb-1 text-[10.5px] uppercase tracking-wide text-muted-foreground">Top reasons for not buying</div>
                        {topRejections.map(([k, v]) => (
                          <div key={k} className="mb-1">
                            <div className="flex justify-between"><span>{k}</span><span className="num text-muted-foreground">{v}</span></div>
                            <div className="h-1 rounded bg-border"><div className="h-1 rounded bg-primary/70" style={{ width: `${(v / rejTotal) * 100}%` }} /></div>
                          </div>
                        ))}
                      </div>
                    )}
                    <div>
                      <div className="mb-1 text-[10.5px] uppercase tracking-wide text-muted-foreground">Strategies</div>
                      {current.map((s) => {
                        const st = run.summary?.[s.id];
                        return (
                          <div key={s.id} className="flex items-center justify-between gap-2 border-t border-border/50 py-1">
                            <span>{s.name}</span>
                            <span className="text-right text-[11px] text-muted-foreground">
                              {s.haltReason ? <span className="text-warn">halted (daily loss)</span> : st ? `${st.passedGate} reliable · ${st.entries} buys · ${st.exits} sells` : "not run"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-[10.5px] text-muted-foreground">Run {fmtTimeAgo(run.startedAt)} · <Link href="/paper" className="underline hover:text-foreground">strategy details and rules</Link></p>
                  </div>
                )}
              </Panel>

              <Panel title="Recent agent runs" icon={Bot}>
                {!data?.agentRuns?.length ? <EmptyState title="No runs recorded yet" /> : (
                  <ul className="divide-y divide-border/60 text-[11.5px]">
                    {data.agentRuns.slice(0, 10).map((r) => (
                      <li key={r.id} className="flex justify-between gap-2 px-3 py-1.5">
                        <span className={cn(r.status === "error" ? "text-down" : r.status === "running" ? "text-primary" : "text-muted-foreground")} title={r.error ?? undefined}>{fmtTimeAgo(r.startedAt)} · {r.status}</span>
                        <span className="num text-muted-foreground">{r.scanned} scanned · {r.entries}B / {r.exits}S</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </div>
          </div>

          <Panel title="Open positions" icon={Wallet}>
            {!data ? <TableSkeleton rows={3} /> : data.positions.length ? (
              <Table head={["Token", "Strategy", "Opened", "Entry", "Current", "Value", "Unrealised P&L"]}>
                {data.positions.map((p) => (
                  <tr key={p.id} className="border-b border-border/60">
                    <td className="px-3 py-2"><TokenCell t={p.token} /></td>
                    <td className="px-2 py-2 text-muted-foreground">{p.strategyName}</td>
                    <td className="px-2 py-2 text-right text-muted-foreground">{fmtTimeAgo(p.openedAt)}</td>
                    <td className="num px-2 py-2 text-right">{fmtPrice(p.entryPrice)}</td>
                    <td className="num px-2 py-2 text-right" title={`marked ${fmtTimeAgo(p.markedAt)}`}>{fmtPrice(p.markPrice)}</td>
                    <td className="num px-2 py-2 text-right">{usd2(p.valueUsd)}</td>
                    <td className={cn("num px-3 py-2 text-right", p.pnlUsd >= 0 ? "text-up" : "text-down")}>{usd2(p.pnlUsd)} ({fmtPct(p.pnlPct)})</td>
                  </tr>
                ))}
              </Table>
            ) : (
              <EmptyState title="No open positions" description="Being flat is a valid decision: the agent waits until a token passes the reliability gate and every rule of a strategy." />
            )}
          </Panel>

          <Panel title="Simulated order history" icon={Activity}>
            {!data ? <TableSkeleton rows={4} /> : data.trades.length ? (
              <div className="max-h-[520px] overflow-y-auto">
                <Table head={["Time", "Token", "Side", "Market", "Fill", "Value", "Fee / slip", "P&L"]} left={3}>
                  {data.trades.map((t) => (
                    <tr key={t.id} className="border-b border-border/60" title={t.reason}>
                      <td className="px-3 py-2 text-muted-foreground" title={new Date(t.ts).toLocaleString()}>{fmtTimeAgo(t.ts)}</td>
                      <td className="px-2 py-2"><TokenCell t={t.token} /><div className="text-[10px] text-muted-foreground">{t.strategyName}</div></td>
                      <td className={cn("px-2 py-2 font-medium", t.side === "BUY" ? "text-up" : "text-down")}>{t.side}</td>
                      <td className="num px-2 py-2 text-right">{fmtPrice(t.marketPrice)}</td>
                      <td className="num px-2 py-2 text-right">{fmtPrice(t.fillPrice)}</td>
                      <td className="num px-2 py-2 text-right">{usd2(t.valueUsd)}</td>
                      <td className="num px-2 py-2 text-right text-muted-foreground">{usd2(t.feeUsd)} / {t.slippagePct.toFixed(2)}%</td>
                      <td className={cn("num px-3 py-2 text-right", t.pnlUsd === null ? "text-muted-foreground" : t.pnlUsd >= 0 ? "text-up" : "text-down")}>{t.pnlUsd === null ? "—" : usd2(t.pnlUsd)}</td>
                    </tr>
                  ))}
                </Table>
              </div>
            ) : (
              <EmptyState title="No simulated orders yet" />
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
