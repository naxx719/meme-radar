"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bot, ChevronDown, FlaskConical, History, LineChart, ListChecks, Wallet } from "lucide-react";
import { ColorType, createChart, LineSeries, type UTCTimestamp } from "lightweight-charts";
import { useApi, qs } from "@/lib/api";
import { fmtPct, fmtPrice, fmtTimeAgo, fmtUsd } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/shell/PageHeader";
import { Panel, Segmented, useQueryState } from "@/components/common";
import { Change, TokenLogo, tokenHref, ChainBadge } from "@/components/token/bits";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/states";

export interface TokenRef { id: string; symbol: string; name: string; chainId: string; address: string; logoUrl: string | null }
interface Check { label: string; rule: string; value: string; passed: boolean }
export interface Stats { profitFactor?: number | null; equity: number; returnPct: number; realizedPnl: number; unrealizedPnl: number; closedTrades: number; wins: number; winRate: number | null; avgWinPct: number | null; avgLossPct: number | null; maxDrawdownPct: number | null }
export interface Strategy { haltReason?: string | null; retired?: boolean; id: string; name: string; description: string; params: Record<string, Record<string, unknown>>; startingBalance: number; cash: number; feesPaid: number; lastRunAt: string | null; openPositions: number; stats: Stats; curve: { t: string; equity: number }[] }
export interface Resp {
  agentRuns?: { id: string; startedAt: string; finishedAt: string | null; status: string; scanned: number; eligible: number; entries: number; exits: number; skipped: number; summary: Record<string, { entries: number; exits: number; held: number; staleHeld: number; evaluated: number; passedGate: number; halted: string | null; duplicatesPrevented: number; rejections: Record<string, number>; candidates: { symbol: string; tokenId: string; passed: boolean; failed: string[] }[] }> | null; error: string | null }[];
  ai: { enabled: boolean; model: string | null; reason?: string };
  lastRunAt: string | null;
  strategies: Strategy[];
  positions: { id: string; strategyId: string; strategyName: string; token: TokenRef; openedAt: string; entryPrice: number; markPrice: number; markedAt: string; quantity: number; costUsd: number; valueUsd: number; pnlUsd: number; pnlPct: number }[];
  trades: { id: string; strategyName: string; token: TokenRef; side: string; ts: string; marketPrice: number; fillPrice: number; valueUsd: number; feeUsd: number; slippagePct: number; pnlUsd: number | null; reason: string }[];
  decisions: { id: string; strategyName: string; token: TokenRef | null; ts: string; action: string; summary: string; checks: Check[]; aiCommentary: string | null; aiModel: string | null }[];
}

const COLORS = ["hsl(var(--primary))", "hsl(var(--warn))", "hsl(var(--up))", "hsl(280 70% 65%)", "hsl(190 80% 55%)", "hsl(330 70% 62%)"];
const usd2 = (v: number) => `${v < 0 ? "−" : ""}$${Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function View() {
  const [strategy, setStrategy] = useQueryState("strategy");
  const { data, error, isLoading, mutate } = useApi<Resp>(`/api/paper${qs({ strategy })}`, { refreshInterval: 30000 });
  const totals = data?.strategies.reduce((a, s) => ({ start: a.start + s.startingBalance, equity: a.equity + s.stats.equity }), { start: 0, equity: 0 });
  const positions = (data?.positions ?? []).filter((p) => !strategy || p.strategyId === strategy);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Paper Trading Agent"
        description="A simulated trading agent that monitors MemeRadar's market data and tests hypothetical strategies with virtual money. A transparent rule engine makes every decision and records why; Claude, when configured, explains decisions but never makes them."
        actions={
          <div className="max-w-full overflow-x-auto"><Segmented
            value={strategy}
            onChange={setStrategy}
            options={[{ value: "", label: "All" }, ...(data?.strategies ?? []).filter((s) => !s.retired).map((s) => ({ value: s.id, label: s.name }))]}
          /></div>
        }
      />
      <div className="flex items-start gap-2 rounded-md border border-warn/30 bg-warn/5 px-3 py-2 text-[11.5px] text-warn">
        <FlaskConical className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          Simulation only. Balances are virtual, no wallet is connected and no real transaction is ever made. Results include simulated fees and liquidity-based slippage but cannot capture real execution, MEV, taxes or failed transactions. Past simulated performance says nothing about future results.
        </span>
      </div>

      {error && !data ? (
        <div className="panel"><ErrorState error={error} retry={() => mutate()} /></div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Kpi label="Virtual balance (all strategies)" value={totals ? usd2(totals.equity) : "…"} sub={totals ? <Change v={((totals.equity - totals.start) / totals.start) * 100} /> : undefined} />
            <Kpi label="Open simulated positions" value={data ? String(data.positions.length) : "…"} />
            <Kpi label="Closed simulated trades" value={data ? String(data.strategies.reduce((a, s) => a + s.stats.closedTrades, 0)) : "…"} />
            <Kpi label="Agent last ran" value={data ? fmtTimeAgo(data.lastRunAt) : "…"} sub={data?.ai.enabled ? `AI commentary: ${data.ai.model}` : "AI commentary off (no API key)"} />
          </div>

          <Panel title="Strategy comparison" icon={LineChart} info="Each strategy has its own virtual $10,000 and its own published rules. Equity = cash + open positions marked at the latest stored market price.">
            {isLoading && !data ? (
              <TableSkeleton rows={3} />
            ) : (
              <div className="grid gap-px bg-border md:grid-cols-3">
                {data!.strategies.map((s, i) => (
                  <StrategyCard key={s.id} s={s} color={COLORS[i % COLORS.length]} active={!strategy || strategy === s.id} onSelect={() => setStrategy(strategy === s.id ? "" : s.id)} />
                ))}
              </div>
            )}
            {data && <EquityChart strategies={data.strategies} />}
          </Panel>

          <Panel title="Open simulated positions" icon={Wallet}>
            {!data ? <TableSkeleton rows={3} /> : positions.length ? (
              <Table head={["Token", "Strategy", "Opened", "Entry", "Mark", "Cost", "Value", "P&L"]}>
                {positions.map((p) => (
                  <tr key={p.id} className="border-b border-border/60">
                    <td className="px-3 py-2"><TokenCell t={p.token} /></td>
                    <td className="px-2 py-2 text-muted-foreground">{p.strategyName}</td>
                    <td className="px-2 py-2 text-right text-muted-foreground" title={new Date(p.openedAt).toLocaleString()}>{fmtTimeAgo(p.openedAt)}</td>
                    <td className="num px-2 py-2 text-right">{fmtPrice(p.entryPrice)}</td>
                    <td className="num px-2 py-2 text-right" title={`marked ${fmtTimeAgo(p.markedAt)}`}>{fmtPrice(p.markPrice)}</td>
                    <td className="num px-2 py-2 text-right">{usd2(p.costUsd)}</td>
                    <td className="num px-2 py-2 text-right">{usd2(p.valueUsd)}</td>
                    <td className={cn("num px-3 py-2 text-right", p.pnlUsd >= 0 ? "text-up" : "text-down")}>{usd2(p.pnlUsd)} ({fmtPct(p.pnlPct)})</td>
                  </tr>
                ))}
              </Table>
            ) : (
              <EmptyState title="No open simulated positions" description="The agent opens a position only when every entry rule of a strategy passes on fresh market data. See the decision log for why recent candidates were skipped." />
            )}
          </Panel>

          <div className="grid gap-4 xl:grid-cols-2">
            <Panel title="Decision log" icon={ListChecks} info="Every simulated buy and sell, plus a sample of near-miss candidates, with the exact rule checks the agent evaluated.">
              {!data ? <TableSkeleton rows={6} /> : data.decisions.length ? (
                <ul className="max-h-[640px] divide-y divide-border/60 overflow-y-auto">
                  {data.decisions.map((d) => <DecisionItem key={d.id} d={d} />)}
                </ul>
              ) : (
                <EmptyState title="No decisions yet" description="The agent runs on every scheduler pass when fresh market data is available." />
              )}
            </Panel>
            <Panel title="Trade history" icon={History} info="Every simulated fill. Fill price includes estimated slippage; fees are charged per side.">
              {!data ? <TableSkeleton rows={6} /> : data.trades.length ? (
                <div className="max-h-[640px] overflow-y-auto">
                  <Table head={["Time", "Token", "Side", "Fill", "Value", "Fee / slip", "P&L"]} left={3}>
                    {data.trades.map((t) => (
                      <tr key={t.id} className="border-b border-border/60" title={t.reason}>
                        <td className="px-3 py-2 text-muted-foreground" title={new Date(t.ts).toLocaleString()}>{fmtTimeAgo(t.ts)}</td>
                        <td className="px-2 py-2"><TokenCell t={t.token} /><div className="text-[10px] text-muted-foreground">{t.strategyName}</div></td>
                        <td className={cn("px-2 py-2 font-medium", t.side === "BUY" ? "text-up" : "text-down")}>{t.side}</td>
                        <td className="num px-2 py-2 text-right">{fmtPrice(t.fillPrice)}</td>
                        <td className="num px-2 py-2 text-right">{usd2(t.valueUsd)}</td>
                        <td className="num px-2 py-2 text-right text-muted-foreground">{usd2(t.feeUsd)} / {t.slippagePct.toFixed(2)}%</td>
                        <td className={cn("num px-3 py-2 text-right", t.pnlUsd === null ? "text-muted-foreground" : t.pnlUsd >= 0 ? "text-up" : "text-down")}>{t.pnlUsd === null ? "—" : usd2(t.pnlUsd)}</td>
                      </tr>
                    ))}
                  </Table>
                </div>
              ) : (
                <EmptyState title="No simulated trades yet" />
              )}
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}

export function Kpi({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="panel px-3 py-2.5">
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="num mt-0.5 text-lg font-semibold">{value}</div>
      {sub && <div className="text-[11px] text-muted-foreground">{sub}</div>}
    </div>
  );
}

function StrategyCard({ s, color, active, onSelect }: { s: Strategy; color: string; active: boolean; onSelect: () => void }) {
  const [open, setOpen] = useState(false);
  const st = s.stats;
  return (
    <div className={cn("bg-panel p-3 transition-opacity", !active && "opacity-50")}>
      <button onClick={onSelect} className="flex w-full items-center gap-2 text-left">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
        <span className="font-medium">{s.name}</span>
        {s.retired && <span className="rounded border px-1 text-[10px] text-muted-foreground">retired · exits only</span>}
      </button>
      {s.haltReason && <p className="mt-1 rounded border border-warn/30 bg-warn/5 px-1.5 py-1 text-[10.5px] text-warn">Halted: {s.haltReason}</p>}
      <p className="mt-1 text-[11px] text-muted-foreground">{s.description}</p>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="num text-xl font-semibold">{usd2(st.equity)}</span>
        <Change v={st.returnPct} className="text-sm" />
      </div>
      <dl className="mt-2 grid grid-cols-3 gap-2 text-[11px]">
        <M k="Realised" v={<span className={st.realizedPnl >= 0 ? "text-up" : "text-down"}>{usd2(st.realizedPnl)}</span>} />
        <M k="Unrealised" v={<span className={st.unrealizedPnl >= 0 ? "text-up" : "text-down"}>{usd2(st.unrealizedPnl)}</span>} />
        <M k="Cash" v={fmtUsd(s.cash)} />
        <M k="Win rate" v={st.winRate === null ? "n/a" : `${st.winRate.toFixed(0)}% (${st.wins}/${st.closedTrades})`} />
        <M k="Avg win / loss" v={st.avgWinPct === null && st.avgLossPct === null ? "n/a" : `${st.avgWinPct === null ? "–" : fmtPct(st.avgWinPct, 0)} / ${st.avgLossPct === null ? "–" : fmtPct(st.avgLossPct, 0)}`} />
        <M k="Max drawdown" v={st.maxDrawdownPct === null ? "n/a" : `${st.maxDrawdownPct.toFixed(1)}%`} />
        <M k="Open" v={String(s.openPositions)} />
        <M k="Fees paid" v={usd2(s.feesPaid)} />
        <M k="Last run" v={fmtTimeAgo(s.lastRunAt)} />
      </dl>
      <button onClick={() => setOpen((o) => !o)} className="mt-2 inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
        <ChevronDown className={cn("h-3 w-3 transition-transform", open && "rotate-180")} /> Rules
      </button>
      {open && <Rules params={s.params} />}
    </div>
  );
}

function Rules({ params }: { params: Record<string, Record<string, unknown>> }) {
  const label = (k: string) => k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
  return (
    <div className="mt-2 space-y-2 rounded border bg-background/40 p-2 text-[10.5px]">
      {Object.entries(params).map(([group, v]) =>
        typeof v === "object" && v ? (
          <div key={group}>
            <div className="font-medium uppercase tracking-wide text-muted-foreground">{group}</div>
            {Object.entries(v).map(([k, val]) => (
              <div key={k} className="flex justify-between gap-2">
                <span className="text-muted-foreground">{label(k)}</span>
                <span className="num">{Array.isArray(val) ? val.join(", ") : String(val)}</span>
              </div>
            ))}
          </div>
        ) : (
          <div key={group} className="flex justify-between"><span className="text-muted-foreground">{label(group)}</span><span className="num">{String(v)}</span></div>
        ),
      )}
    </div>
  );
}

function M({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="truncate text-muted-foreground">{k}</dt>
      <dd className="num truncate">{v}</dd>
    </div>
  );
}

function EquityChart({ strategies }: { strategies: Strategy[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const has = strategies.some((s) => s.curve.length >= 2);
  useEffect(() => {
    if (!ref.current || !has) return;
    const css = (v: string) => `hsl(${getComputedStyle(document.documentElement).getPropertyValue(v).trim()})`;
    const chart = createChart(ref.current, {
      height: 220,
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: css("--muted-foreground"), fontFamily: "var(--font-geist-mono)", fontSize: 11 },
      grid: { vertLines: { color: css("--border") }, horzLines: { color: css("--border") } },
      rightPriceScale: { borderColor: css("--border") },
      timeScale: { borderColor: css("--border"), timeVisible: true },
    });
    const resolved = [css("--primary"), css("--warn"), css("--up"), "hsl(280 70% 65%)", "hsl(190 80% 55%)", "hsl(330 70% 62%)"];
    strategies.forEach((s, i) => {
      if (s.curve.length < 2) return;
      const ser = chart.addSeries(LineSeries, { color: resolved[i % resolved.length], lineWidth: 2, priceFormat: { type: "custom", formatter: (p: number) => `$${p.toFixed(0)}` } });
      ser.setData(s.curve.map((c) => ({ time: Math.floor(new Date(c.t).getTime() / 1000) as UTCTimestamp, value: c.equity })));
    });
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [strategies, has]);
  return (
    <div className="border-t p-2">
      {has ? <div ref={ref} style={{ height: 220 }} /> : <div className="py-6 text-center text-xs text-muted-foreground">The equity curve appears after the agent has run a few times.</div>}
    </div>
  );
}

export function DecisionItem({ d }: { d: Resp["decisions"][number] }) {
  const [open, setOpen] = useState(false);
  const tone = d.action === "BUY" ? "text-up border-up/30" : d.action === "SELL" ? "text-down border-down/30" : "text-muted-foreground border-border";
  return (
    <li className="px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className={cn("rounded border px-1.5 font-medium", tone)}>{d.action}</span>
        {d.token && <TokenCell t={d.token} />}
        <span className="text-muted-foreground">· {d.strategyName} · <time title={new Date(d.ts).toLocaleString()}>{fmtTimeAgo(d.ts)}</time></span>
      </div>
      <p className="mt-1 text-xs">{d.summary}</p>
      {d.aiCommentary && (
        <div className="mt-1.5 flex gap-1.5 rounded border border-primary/20 bg-primary/5 px-2 py-1.5 text-[11.5px]">
          <Bot className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
          <div>
            <span className="text-[10px] uppercase tracking-wide text-primary">AI commentary · explains, does not decide</span>
            <p>{d.aiCommentary}</p>
          </div>
        </div>
      )}
      <button onClick={() => setOpen((o) => !o)} className="mt-1 inline-flex items-center gap-1 text-[10.5px] text-muted-foreground hover:text-foreground">
        <ChevronDown className={cn("h-3 w-3 transition-transform", open && "rotate-180")} /> {d.checks.length} rule checks
      </button>
      {open && (
        <table className="mt-1 w-full text-[10.5px]">
          <tbody>
            {d.checks.map((c, i) => (
              <tr key={i} className="border-t border-border/50">
                <td className={cn("py-0.5 pr-2", c.passed ? "text-up" : "text-down")}>{c.passed ? "✓" : "✗"}</td>
                <td className="py-0.5 pr-2">{c.label}</td>
                <td className="num py-0.5 pr-2">{c.value}</td>
                <td className="py-0.5 text-muted-foreground">{c.rule}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </li>
  );
}

export function TokenCell({ t }: { t: TokenRef }) {
  return (
    <Link href={tokenHref(t)} className="inline-flex items-center gap-1.5 hover:text-primary">
      <TokenLogo src={t.logoUrl} symbol={t.symbol} size={18} />
      <span className="font-medium">${t.symbol}</span>
      <ChainBadge chainId={t.chainId} />
    </Link>
  );
}

export function Table({ head, left = 2, children }: { head: string[]; left?: number; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-[12px]">
        <thead>
          <tr className="border-b text-[10.5px] uppercase tracking-wide text-muted-foreground">
            {head.map((h, i) => (
              <th key={h} className={cn("px-2 py-2 font-medium", i < left ? "text-left" : "text-right", i === 0 && "px-3", i === head.length - 1 && "px-3")}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
