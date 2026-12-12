"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { mutate as globalMutate } from "swr";
import { Bell, BellOff, Check, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useApi, send } from "@/lib/api";
import type { Token } from "@/lib/types";
import { fmtTimeAgo, fmtUsd, fmtDateTime } from "@/lib/format";
import { computePnl, sumPortfolio, type PnlResult } from "@/lib/pnl";
import { ALERT_TYPE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/shell/PageHeader";
import { useLive as useLiveTicks, useLiveToken, useWatchTokens } from "@/components/shell/LiveProvider";
import { Change, Price, RiskBadge, Sparkline, TokenIdentity, tokenHref } from "@/components/token/bits";
import { Button } from "@/components/ui/button";
import { Input, Label, NativeSelect } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/states";

interface Item { id: string; addedAt: string; priceWhenAdded: number | null; buyPrice: number | null; amount: number | null; notes: string | null; pnl: PnlResult; changeSinceAddedPct: number | null; token: Token }
interface WL { id: string; name: string; items: Item[] }

export function View() {
  const params = useSearchParams();
  const [tab, setTab] = useState(() => params.get("tab") ?? "watchlists");
  return (
    <div>
      <PageHeader
        title="Watchlist & Alerts"
        description="Track tokens, record a hypothetical entry price to follow paper P&L, and get alerts. MemeRadar never trades, never connects a wallet and never asks for keys."
      />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="watchlists"><Star className="mr-1 h-3.5 w-3.5" /> Watchlists</TabsTrigger>
          <TabsTrigger value="alerts"><Bell className="mr-1 h-3.5 w-3.5" /> Alert rules</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>
        <TabsContent value="watchlists" className="mt-3"><Watchlists /></TabsContent>
        <TabsContent value="alerts" className="mt-3"><Alerts /></TabsContent>
        <TabsContent value="notifications" className="mt-3"><Notifications /></TabsContent>
      </Tabs>
    </div>
  );
}

// ─────────────────────────── Watchlists ───────────────────────────
function Watchlists() {
  const { data, error, isLoading, mutate } = useApi<{ items: WL[] }>("/api/watchlists");
  const [active, setActive] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const lists = data?.items ?? [];
  const wl = lists.find((l) => l.id === active) ?? lists[0];
  useWatchTokens(wl ? wl.items.map((i) => i.token.id) : []);
  const refresh = () => { mutate(); globalMutate("/api/watchlists"); };

  if (error && !data) return <div className="panel"><ErrorState error={error} retry={() => mutate()} /></div>;
  if (isLoading && !data) return <div className="panel"><TableSkeleton /></div>;

  const create = async () => {
    if (!newName.trim()) return;
    try {
      const r = await send<{ id: string }>("/api/watchlists", "POST", { name: newName.trim() });
      setNewName("");
      setActive(r.id);
      refresh();
    } catch (e) { toast.error((e as Error).message); }
  };
  const remove = async () => {
    if (!wl || !confirm(`Delete watchlist “${wl.name}”?`)) return;
    await send(`/api/watchlists/${wl.id}`, "DELETE");
    setActive(null);
    refresh();
  };
  const rename = async () => {
    if (!wl) return;
    const name = prompt("Rename watchlist", wl.name);
    if (!name?.trim()) return;
    await send(`/api/watchlists/${wl.id}`, "PATCH", { name: name.trim() });
    refresh();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {lists.map((l) => (
          <button key={l.id} onClick={() => setActive(l.id)} className={cn("rounded-md border px-3 py-1.5 text-xs", wl?.id === l.id ? "bg-accent text-foreground" : "text-muted-foreground")}>
            {l.name} <span className="ml-1 text-muted-foreground">{l.items.length}</span>
          </button>
        ))}
        <form onSubmit={(e) => { e.preventDefault(); create(); }} className="flex items-center gap-1">
          <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="New list" className="h-8 w-32" maxLength={60} />
          <Button size="sm" variant="outline" type="submit"><Plus /></Button>
        </form>
        {wl && (
          <div className="ml-auto flex gap-1">
            <Button size="sm" variant="ghost" onClick={rename}><Pencil /> Rename</Button>
            {lists.length > 1 && <Button size="sm" variant="ghost" onClick={remove}><Trash2 /> Delete</Button>}
          </div>
        )}
      </div>
      {wl && <ListView wl={wl} refresh={refresh} />}
    </div>
  );
}

function ListView({ wl, refresh }: { wl: WL; refresh: () => void }) {
  const { ticks } = useLiveTicks();
  const rows = wl.items.map((i) => {
    const price = ticks.get(i.token.id)?.priceUsd ?? i.token.priceUsd;
    return { item: i, pnl: computePnl({ buyPrice: i.buyPrice, amount: i.amount, currentPrice: price }) };
  });
  const total = sumPortfolio(rows.map((r) => r.pnl));
  if (!wl.items.length)
    return <div className="panel"><EmptyState icon={Star} title="This watchlist is empty" description={<>Use the ☆ button on any token to add it. Find tokens on the <Link href="/" className="text-primary hover:underline">Dashboard</Link> or in the <Link href="/explorer" className="text-primary hover:underline">Explorer</Link>.</>} /></div>;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Box label="Hypothetical cost" value={fmtUsd(total.costBasis)} />
        <Box label="Hypothetical value" value={fmtUsd(total.currentValue)} />
        <Box label="Paper P&L" value={<span className={cn((total.pnlUsd ?? 0) >= 0 ? "text-up" : "text-down")}>{fmtUsd(total.pnlUsd)}</span>} />
        <Box label="Paper P&L %" value={<Change v={total.pnlPct} />} />
      </div>
      <p className="text-[11px] text-muted-foreground">Hypothetical only, based on the entry price and amount you enter and the latest recorded price. Excludes fees, slippage, taxes and liquidity limits; real exits in thin pools can be far worse.</p>
      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[900px] text-xs">
          <thead className="text-[10px] uppercase tracking-wide text-muted-foreground">
            <tr className="border-b">
              <th className="px-3 py-2 text-left">Token</th>
              <th className="text-right">Price</th>
              <th className="text-right">24h</th>
              <th className="text-center">24h chart</th>
              <th className="text-right">Since added</th>
              <th className="text-right">Entry price</th>
              <th className="text-right">Amount</th>
              <th className="text-right">Paper P&L</th>
              <th className="text-center">Risk</th>
              <th className="px-3 text-right" />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ item, pnl }) => <Row key={item.id} wlId={wl.id} item={item} pnl={pnl} refresh={refresh} />)}
          </tbody>
        </table>
      </div>
    </>
  );
}


function Row({ wlId, item, pnl, refresh }: { wlId: string; item: Item; pnl: PnlResult; refresh: () => void }) {
  const t = useLiveToken(item.token);
  const [edit, setEdit] = useState(false);
  const [buy, setBuy] = useState(item.buyPrice?.toString() ?? "");
  const [amt, setAmt] = useState(item.amount?.toString() ?? "");
  const [notes, setNotes] = useState(item.notes ?? "");
  const save = async () => {
    const n = (v: string) => (v.trim() === "" ? null : Number(v));
    const b = n(buy), a = n(amt);
    if ((b !== null && !(b > 0)) || (a !== null && !(a > 0))) return toast.error("Entry price and amount must be positive numbers");
    try {
      await send(`/api/watchlists/${wlId}/items/${item.id}`, "PATCH", { buyPrice: b, amount: a, notes: notes.trim() || null });
      setEdit(false);
      refresh();
    } catch (e) { toast.error((e as Error).message); }
  };
  const remove = async () => {
    await send(`/api/watchlists/${wlId}/items/${item.id}`, "DELETE");
    refresh();
  };
  return (
    <tr className="border-b border-border/60 last:border-0 hover:bg-panel-2/50">
      <td className="px-3 py-2">
        <Link href={tokenHref(t)}><TokenIdentity t={t} size={24} /></Link>
        {item.notes && !edit && <div className="mt-0.5 max-w-[220px] truncate text-[10px] text-muted-foreground">{item.notes}</div>}
        {edit && <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes" className="mt-1 h-7 text-xs" maxLength={500} />}
      </td>
      <td className="text-right"><Price v={t.priceUsd} /></td>
      <td className="text-right"><Change v={t.priceChange24h} /></td>
      <td className="text-center"><Sparkline data={t.sparkline} /></td>
      <td className="text-right"><Change v={item.priceWhenAdded && t.priceUsd != null ? ((t.priceUsd - item.priceWhenAdded) / item.priceWhenAdded) * 100 : null} /><div className="text-[10px] text-muted-foreground">{fmtTimeAgo(item.addedAt)}</div></td>
      <td className="text-right">{edit ? <Input value={buy} onChange={(e) => setBuy(e.target.value)} inputMode="decimal" placeholder="$ per token" className="ml-auto h-7 w-28 text-right text-xs" /> : <span className="num">{item.buyPrice ? `$${item.buyPrice.toPrecision(4)}` : "—"}</span>}</td>
      <td className="text-right">{edit ? <Input value={amt} onChange={(e) => setAmt(e.target.value)} inputMode="decimal" placeholder="tokens" className="ml-auto h-7 w-28 text-right text-xs" /> : <span className="num">{item.amount?.toLocaleString() ?? "—"}</span>}</td>
      <td className="text-right">
        <div className={cn("num", (pnl.pnlUsd ?? 0) >= 0 ? "text-up" : "text-down")}>{fmtUsd(pnl.pnlUsd)}</div>
        <Change v={pnl.pnlPct} className="text-[10px]" />
      </td>
      <td className="text-center"><RiskBadge level={t.riskLevel} compact /></td>
      <td className="px-3 text-right">
        <div className="flex justify-end gap-0.5">
          {edit ? (
            <>
              <Button size="icon" variant="ghost" onClick={save} aria-label="Save"><Check /></Button>
              <Button size="icon" variant="ghost" onClick={() => setEdit(false)} aria-label="Cancel"><X /></Button>
            </>
          ) : (
            <Button size="icon" variant="ghost" onClick={() => setEdit(true)} aria-label="Edit entry"><Pencil /></Button>
          )}
          <Button size="icon" variant="ghost" onClick={remove} aria-label="Remove"><Trash2 /></Button>
        </div>
      </td>
    </tr>
  );
}

function Box({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="panel px-3 py-2.5">
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="num mt-1 text-lg font-semibold">{value}</div>
    </div>
  );
}

// ─────────────────────────── Alerts ───────────────────────────
interface Rule {
  id: string; type: string; name: string; scope: string; tokenId: string | null; chainId: string | null; params: Record<string, unknown>;
  channels: string[]; cooldownMinutes: number; enabled: boolean; lastTriggeredAt: string | null; createdAt: string;
  token: { id: string; symbol: string; chainId: string; address: string } | null; _count: { notifications: number };
}

const PARAM_FIELDS: Record<string, { key: string; label: string; type: "number" | "select"; options?: string[] }[]> = {
  NEW_TOKEN: [{ key: "minLiquidity", label: "Min liquidity ($)", type: "number" }],
  VOLUME_SPIKE: [{ key: "multiplier", label: "1h volume ≥ × hourly avg", type: "number" }, { key: "minVolume1h", label: "Min 1h volume ($)", type: "number" }],
  LIQUIDITY_DROP: [{ key: "dropPct", label: "Change ≥ (%) within 6h", type: "number" }, { key: "direction", label: "Direction", type: "select", options: ["drop", "rise", "both"] }],
  MCAP_MILESTONE: [],
  PRICE_CHANGE: [{ key: "pct", label: "Move ≥ (%)", type: "number" }, { key: "window", label: "Window", type: "select", options: ["5m", "15m", "1h", "24h"] }, { key: "direction", label: "Direction", type: "select", options: ["both", "up", "down"] }],
  SOCIAL_SPIKE: [{ key: "minMentions1h", label: "Min genuine mentions in 1h", type: "number" }],
  NEWS: [],
  RISK_WARNING: [],
  WHALE_MOVEMENT: [{ key: "top10ChangePts", label: "Top-10 share change ≥ (pts)", type: "number" }],
};

/** One-click smart alerts. Each creates an ordinary, editable rule. */
const PRESETS: { name: string; type: string; scope: "all" | "watchlist"; params: Record<string, unknown>; cooldownMinutes: number; hint: string }[] = [
  { name: "New launches with ≥$25k liquidity", type: "NEW_TOKEN", scope: "all", params: { minLiquidity: 25000 }, cooldownMinutes: 30, hint: "Newly discovered coins on any enabled chain" },
  { name: "Volume spikes (5× normal)", type: "VOLUME_SPIKE", scope: "all", params: { multiplier: 5, minVolume1h: 25000 }, cooldownMinutes: 120, hint: "Last hour vs. 23h average, ≥$25k" },
  { name: "Liquidity changes on my watchlist", type: "LIQUIDITY_DROP", scope: "watchlist", params: { dropPct: 25, direction: "both" }, cooldownMinutes: 60, hint: "±25% within 6 hours" },
  { name: "Unusual price moves on my watchlist", type: "PRICE_CHANGE", scope: "watchlist", params: { pct: 15, window: "15m", direction: "both" }, cooldownMinutes: 60, hint: "±15% within 15 minutes" },
  { name: "Social attention spikes", type: "SOCIAL_SPIKE", scope: "all", params: { minMentions1h: 10 }, cooldownMinutes: 120, hint: "≥10 genuine mentions in 1h" },
  { name: "Security warnings on my watchlist", type: "RISK_WARNING", scope: "watchlist", params: {}, cooldownMinutes: 0, hint: "Risk label turns High (honeypot, liquidity pull…)" },
  { name: "Important news (security, listings, regulation)", type: "NEWS", scope: "all", params: { categories: ["SECURITY_INCIDENT", "EXCHANGE_LISTING", "REGULATORY"] }, cooldownMinutes: 0, hint: "Linked tokens and security incidents" },
];

function Presets({ existing, onCreated }: { existing: string[]; onCreated: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const add = async (p: (typeof PRESETS)[number]) => {
    setBusy(p.name);
    try {
      await send("/api/alerts", "POST", { type: p.type, name: p.name, scope: p.scope, tokenId: null, params: p.params, cooldownMinutes: p.cooldownMinutes, channels: ["web"] });
      onCreated();
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="panel p-3">
      <div className="mb-2 text-[12px] font-medium">Smart alert presets</div>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => {
          const has = existing.includes(p.name);
          return (
            <button key={p.name} disabled={has || busy !== null} onClick={() => add(p)} title={p.hint} className={cn("rounded-md border px-2.5 py-1.5 text-left text-[11.5px] transition-colors", has ? "border-up/30 text-up" : "hover:border-primary/50 hover:bg-panel-2")}>
              <div>{has ? "✓ " : "+ "}{p.name}</div>
              <div className="text-[10px] text-muted-foreground">{p.hint}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Alerts() {
  const { data, error, isLoading, mutate } = useApi<{ items: Rule[]; defaults: Record<string, Record<string, unknown>> }>("/api/alerts");
  const toggle = async (r: Rule) => { await send(`/api/alerts/${r.id}`, "PATCH", { enabled: !r.enabled }); mutate(); };
  const del = async (r: Rule) => { if (!confirm(`Delete alert “${r.name}”?`)) return; await send(`/api/alerts/${r.id}`, "DELETE"); mutate(); };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-[12px] text-muted-foreground">Alerts are evaluated by the background jobs and delivered in-app (bell icon). Telegram delivery works when a bot token and your chat ID are set; email is prepared but not yet wired to a provider.</p>
        <NewAlert defaults={data?.defaults ?? {}} onCreated={() => mutate()} />
      </div>
      <Presets existing={(data?.items ?? []).map((r) => r.name)} onCreated={() => mutate()} />
      <div className="panel overflow-hidden">
        {error && !data ? <ErrorState error={error} retry={() => mutate()} /> : isLoading && !data ? <TableSkeleton rows={4} /> : !data?.items.length ? (
          <EmptyState icon={Bell} title="No alert rules yet" description="Create one for new launches, volume spikes, liquidity drops, price moves, social spikes, news or risk changes." />
        ) : (
          <ul className="divide-y">
            {data.items.map((r) => (
              <li key={r.id} className={cn("flex flex-wrap items-center gap-3 px-3 py-2.5", !r.enabled && "opacity-55")}>
                <Switch checked={r.enabled} onCheckedChange={() => toggle(r)} aria-label="Enable alert" />
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium">{r.name}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {ALERT_TYPE_LABELS[r.type]} · {r.scope === "token" && r.token ? <Link className="text-primary" href={tokenHref(r.token)}>${r.token.symbol}</Link> : r.scope === "watchlist" ? "watchlist tokens" : `all tokens${r.chainId ? ` on ${r.chainId}` : ""}`}
                    {Object.keys(r.params).length > 0 && ` · ${Object.entries(r.params).filter(([, v]) => !(Array.isArray(v) && !v.length)).map(([k, v]) => `${k}=${v}`).join(", ")}`}
                    {` · cooldown ${r.cooldownMinutes}m · ${r.channels.join(", ")}`}
                  </div>
                </div>
                <div className="text-right text-[11px] text-muted-foreground">
                  {r._count.notifications} fired<br />{r.lastTriggeredAt ? `last ${fmtTimeAgo(r.lastTriggeredAt)}` : "never"}
                </div>
                <Button size="icon" variant="ghost" onClick={() => del(r)} aria-label="Delete alert"><Trash2 /></Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function NewAlert({ defaults, onCreated }: { defaults: Record<string, Record<string, unknown>>; onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("VOLUME_SPIKE");
  const [name, setName] = useState("");
  const [scope, setScope] = useState("watchlist");
  const [tokenQ, setTokenQ] = useState("");
  const [token, setToken] = useState<Token | null>(null);
  const [params, setParams] = useState<Record<string, string>>({}); // user overrides; defaults fill the rest
  const [cooldown, setCooldown] = useState("60");
  const [telegram, setTelegram] = useState(false);
  const { data: search } = useApi<{ items: Token[] }>(scope === "token" && tokenQ.length > 1 && !token ? `/api/tokens/search?q=${encodeURIComponent(tokenQ)}` : null, { refreshInterval: 0 });
  const value = (k: string) => params[k] ?? (defaults[type]?.[k] !== undefined && !Array.isArray(defaults[type][k]) ? String(defaults[type][k]) : "");
  const changeType = (t: string) => {
    setType(t);
    setParams({});
    if (t === "NEW_TOKEN") setScope("all");
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const p: Record<string, unknown> = {};
    for (const f of PARAM_FIELDS[type]) if (value(f.key) !== "") p[f.key] = f.type === "number" ? Number(value(f.key)) : value(f.key);
    try {
      await send("/api/alerts", "POST", { type, name: name.trim() || `${ALERT_TYPE_LABELS[type]}${token ? ` · $${token.symbol}` : ""}`, scope, tokenId: token?.id ?? null, params: p, cooldownMinutes: Number(cooldown) || 60, channels: telegram ? ["web", "telegram"] : ["web"] });
      toast.success("Alert created");
      setOpen(false);
      setName(""); setToken(null); setTokenQ("");
      onCreated();
    } catch (err) { toast.error((err as Error).message); }
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><Plus /> New alert</Button></DialogTrigger>
      <DialogContent title="New alert rule" description="Alerts describe market events. They are not trading signals.">
        <form onSubmit={submit} className="space-y-3">
          <div>
            <Label>Type</Label>
            <NativeSelect value={type} onChange={(e) => changeType(e.target.value)}>
              {Object.entries(ALERT_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </NativeSelect>
          </div>
          <div>
            <Label>Applies to</Label>
            <NativeSelect value={scope} onChange={(e) => setScope(e.target.value)}>
              <option value="watchlist">Tokens in my watchlists</option>
              <option value="token">A specific token</option>
              <option value="all">All tracked tokens</option>
            </NativeSelect>
          </div>
          {scope === "token" && (
            <div>
              <Label>Token</Label>
              {token ? (
                <div className="flex items-center justify-between rounded-md border px-2 py-1.5"><TokenIdentity t={token} size={20} /><button type="button" onClick={() => setToken(null)}><X className="h-4 w-4" /></button></div>
              ) : (
                <>
                  <Input value={tokenQ} onChange={(e) => setTokenQ(e.target.value)} placeholder="Search ticker or address" />
                  {search?.items.length ? (
                    <ul className="mt-1 max-h-40 overflow-y-auto rounded-md border">
                      {search.items.map((t) => <li key={t.id}><button type="button" onClick={() => setToken(t)} className="w-full px-2 py-1.5 text-left hover:bg-accent"><TokenIdentity t={t} size={18} /></button></li>)}
                    </ul>
                  ) : null}
                </>
              )}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            {PARAM_FIELDS[type].map((f) => (
              <div key={f.key}>
                <Label>{f.label}</Label>
                {f.type === "select" ? (
                  <NativeSelect value={value(f.key)} onChange={(e) => setParams({ ...params, [f.key]: e.target.value })}>{f.options!.map((o) => <option key={o}>{o}</option>)}</NativeSelect>
                ) : (
                  <Input inputMode="decimal" value={value(f.key)} onChange={(e) => setParams({ ...params, [f.key]: e.target.value.replace(/[^0-9.]/g, "") })} />
                )}
              </div>
            ))}
            <div>
              <Label>Cooldown (minutes)</Label>
              <Input inputMode="numeric" value={cooldown} onChange={(e) => setCooldown(e.target.value.replace(/\D/g, ""))} />
            </div>
          </div>
          <div>
            <Label>Name (optional)</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder={ALERT_TYPE_LABELS[type]} />
          </div>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <Switch checked={telegram} onCheckedChange={setTelegram} /> Also send to Telegram (needs your chat ID in Settings)
          </label>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={scope === "token" && !token}>Create alert</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────── Notifications ───────────────────────────
function Notifications() {
  const { data, mutate } = useApi<{ items: { id: string; title: string; body: string; createdAt: string; readAt: string | null; token: { id: string; symbol: string; chainId: string; address: string } | null }[]; unread: number }>("/api/notifications");
  const markAll = async () => { await send("/api/notifications", "POST", { all: true }); mutate(); globalMutate("/api/notifications"); };
  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b px-3 py-2 text-xs">
        <span>{data?.unread ?? 0} unread</span>
        <Button size="xs" variant="ghost" onClick={markAll} disabled={!data?.unread}><BellOff /> Mark all read</Button>
      </div>
      {!data?.items.length ? <EmptyState icon={Bell} title="No notifications" /> : (
        <ul className="divide-y">
          {data.items.map((n) => (
            <li key={n.id} className={cn("px-3 py-2.5", !n.readAt && "bg-primary/5")}>
              <div className="flex justify-between gap-2"><span className="text-[13px] font-medium">{n.title}</span><span className="text-[11px] text-muted-foreground" title={fmtDateTime(n.createdAt)}>{fmtTimeAgo(n.createdAt)}</span></div>
              <div className="text-xs text-muted-foreground">{n.body}</div>
              {n.token && <Link href={tokenHref(n.token)} className="text-[11px] text-primary hover:underline">${n.token.symbol} →</Link>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

