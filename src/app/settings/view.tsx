"use client";
import { useState, useSyncExternalStore } from "react";
import { CheckCircle2, CircleDashed, KeyRound, Loader2, Play, Save, Server, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useApi, send } from "@/lib/api";
import type { SourceStatus } from "@/lib/types";
import { fmtDateTime, fmtNum, fmtTimeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/shell/PageHeader";
import { Panel } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ErrorState, TableSkeleton } from "@/components/states";
import { Tip } from "@/components/ui/tooltip";
import { IntegrationsPanel, type Integration } from "../trending-early/view";
import { Activity, ShieldCheck } from "lucide-react";

interface Job {
  name: string; label: string; description: string; defaultInterval: number; intervalSeconds: number; enabled: boolean;
  lastRun: { status: string; startedAt: string; finishedAt: string | null; error: string | null; stats: Record<string, unknown> | null } | null;
  lastSuccessAt: string | null;
}
interface Status {
  chains: string[]; mockDataAllowed: boolean; workerLastActivity: string | null; workerIdleSeconds: number | null;
  ai: { enabled: boolean; provider: string; model: string | null; reason?: string };
  config: Record<string, boolean | string>;
  counts: { tokens: string | number; posts: string | number; articles: string | number; points: string | number };
  sources: SourceStatus[];
  jobs: Job[];
  health: { healthy: boolean; schedulerLastRunAt: string | null; schedulerLastTrigger: string | null; marketDataLastOkAt: string | null; staleThresholdMinutes: number; openIncidents: { kind: string; subject: string; message: string; since: string }[]; recentEvents: { kind: string; subject: string; message: string; ts: string; resolvedAt: string | null }[]; notificationChannels: { webhook: boolean; telegram: boolean } };
  quality: { total: number; checked: number; reliable: number; stale: number; unconfirmedPair: number; issues: { check: string; tokens: number }[] };
  integrations: Integration[];
}

const ADMIN_KEY = "mr_admin_token";
const ADMIN_EVENT = "mr-admin-token";
function subscribeAdmin(cb: () => void) {
  window.addEventListener(ADMIN_EVENT, cb);
  return () => window.removeEventListener(ADMIN_EVENT, cb);
}
const STATE_CLS: Record<string, string> = { ok: "text-up", degraded: "text-warn", failing: "text-down", not_configured: "text-muted-foreground", never_run: "text-muted-foreground" };

export function View() {
  const { data, error, isLoading, mutate } = useApi<Status>("/api/status", { refreshInterval: 15000 });
  const admin = useSyncExternalStore(subscribeAdmin, () => sessionStorage.getItem(ADMIN_KEY) ?? "", () => "");
  const saveAdmin = (v: string) => { sessionStorage.setItem(ADMIN_KEY, v); window.dispatchEvent(new Event(ADMIN_EVENT)); };
  const headers = admin ? { "x-admin-token": admin } : undefined;

  if (error && !data) return <div className="panel"><ErrorState error={error} retry={() => mutate()} /></div>;
  if (isLoading || !data) return <div className="panel"><TableSkeleton /></div>;
  const workerAge = data.workerIdleSeconds === null ? null : data.workerIdleSeconds / 60;

  return (
    <div className="space-y-4">
      <PageHeader title="Settings" description="Data source health, background job schedules, and your notification preferences. API keys live only in the server's environment (.env) and are never sent to the browser; this page shows whether each one is present." />

      <div className="grid gap-3 md:grid-cols-4">
        <Box label="Background jobs" value={workerAge === null ? "Never ran" : workerAge < 5 ? "Running" : `Idle ${Math.round(workerAge)}m`} cls={workerAge !== null && workerAge < 5 ? "text-up" : workerAge !== null && workerAge < 30 ? "text-warn" : "text-down"} sub={data.workerLastActivity ? `last job ${fmtTimeAgo(data.workerLastActivity)}${data.health.schedulerLastTrigger ? ` (${data.health.schedulerLastTrigger})` : ""}` : "no scheduler has run yet"} />
        <Box label="Tracked tokens" value={fmtNum(Number(data.counts.tokens))} sub={`${fmtNum(Number(data.counts.points))} price points`} />
        <Box label="Social posts / articles" value={`${fmtNum(Number(data.counts.posts))} / ${fmtNum(Number(data.counts.articles))}`} />
        <Box label="AI analysis" value={data.ai.enabled ? "Enabled" : "Rule-based"} cls={data.ai.enabled ? "text-up" : "text-muted-foreground"} sub={data.ai.enabled ? data.ai.model ?? "" : data.ai.reason} />
      </div>
      {data.mockDataAllowed && <div className="rounded-md border border-warn/40 bg-warn/10 px-3 py-2 text-xs text-warn">ALLOW_MOCK_DATA is on: development mock tokens (labelled MOCK) are shown alongside real data. Turn it off in production.</div>}


      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Scheduler health & incidents" icon={Activity} bodyClassName="p-3 space-y-2 text-xs" info="Incidents open when a critical job fails 3 runs in a row or no job ran for 30 minutes, and close on recovery. Each is sent once to the operator channel. /api/health returns 503 while unhealthy, for external uptime monitors.">
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <span className={data.health.healthy ? "text-up" : "text-down"}>{data.health.healthy ? "Healthy" : "Unhealthy"}</span>
            <span className="text-muted-foreground">market data refreshed {fmtTimeAgo(data.health.marketDataLastOkAt)}</span>
            <span className="text-muted-foreground">notifications: {data.health.notificationChannels.webhook || data.health.notificationChannels.telegram ? [data.health.notificationChannels.webhook && "webhook", data.health.notificationChannels.telegram && "Telegram"].filter(Boolean).join(", ") : "none configured (set OPS_WEBHOOK_URL or OPS_TELEGRAM_CHAT_ID)"}</span>
          </div>
          {data.health.openIncidents.map((i, k) => <p key={k} className="rounded border border-down/30 bg-down/5 px-2 py-1 text-down">{i.message} <span className="text-muted-foreground">· since {fmtTimeAgo(i.since)}</span></p>)}
          {data.health.recentEvents.length ? (
            <ul className="max-h-48 divide-y divide-border/60 overflow-y-auto">
              {data.health.recentEvents.map((e, k) => <li key={k} className="py-1"><span className={e.kind.endsWith("RECOVERED") ? "text-up" : "text-warn"}>{e.kind.replace("_", " ").toLowerCase()}</span> · {e.message} <span className="text-muted-foreground">{fmtTimeAgo(e.ts)}</span></li>)}
            </ul>
          ) : <p className="text-muted-foreground">No incidents recorded.</p>}
          <p className="text-[11px] text-muted-foreground">Scheduling: a Vercel Schedule calls /api/cron every 15 minutes (Hobby plan limit, up to 15 min jitter), open pages call /api/tick about once a minute, and an external cron service can call <code>/api/cron</code> with <code>Authorization: Bearer CRON_SECRET</code> as often as every minute. All triggers share one lease, so passes never overlap.</p>
        </Panel>
        <Panel title="Data quality" icon={ShieldCheck} bodyClassName="p-3 space-y-2 text-xs" info="Automated checks on every active token: address format, confirmed trading pair, chain identification, duplicates, freshness, cross-source price agreement, price jumps, liquidity history and suspicious volume. Tokens below 60% are excluded from Trending Early and from paper trading.">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div><div className="num text-base font-semibold">{fmtNum(data.quality.total)}</div><div className="text-muted-foreground">active tokens</div></div>
            <div><div className="num text-base font-semibold text-up">{fmtNum(data.quality.reliable)}</div><div className="text-muted-foreground">reliable (≥60%)</div></div>
            <div><div className="num text-base font-semibold text-warn">{fmtNum(data.quality.stale)}</div><div className="text-muted-foreground">stale (&gt;15 min)</div></div>
            <div><div className="num text-base font-semibold">{fmtNum(data.quality.unconfirmedPair)}</div><div className="text-muted-foreground">no confirmed pair</div></div>
          </div>
          {data.quality.issues.length > 0 && (
            <ul className="space-y-0.5">
              {data.quality.issues.map((i) => <li key={i.check} className="flex justify-between"><span>{i.check}</span><span className="num text-muted-foreground">{fmtNum(i.tokens)} tokens</span></li>)}
            </ul>
          )}
        </Panel>
      </div>
      <IntegrationsPanel items={data.integrations} active={data.integrations.filter((i) => i.state === "collecting" && i.id !== "rss").length} />

      <Panel title="Data sources" icon={Server} info="Last successful update per provider. Failing sources show their last error; their data is marked stale rather than replaced with invented values.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-xs">
            <thead className="text-[10px] uppercase text-muted-foreground"><tr className="border-b"><th className="px-3 py-2 text-left">Source</th><th className="text-left">State</th><th className="text-right">Last success</th><th className="text-right">Last attempt</th><th className="text-right">Items</th><th className="px-3 text-left">Last error</th></tr></thead>
            <tbody>
              {data.sources.map((s) => (
                <tr key={s.id} className="border-b border-border/60 last:border-0">
                  <td className="px-3 py-1.5 font-medium">{s.label}</td>
                  <td className={STATE_CLS[s.state]}>{s.state.replace("_", " ")}{s.consecutiveFailures > 1 && ` (${s.consecutiveFailures}×)`}</td>
                  <td className="text-right" title={fmtDateTime(s.lastSuccessAt)}>{fmtTimeAgo(s.lastSuccessAt)}</td>
                  <td className="text-right">{fmtTimeAgo(s.lastAttemptAt)}</td>
                  <td className="num text-right">{s.lastItemCount ?? "—"}</td>
                  <td className="max-w-[320px] truncate px-3 text-muted-foreground" title={s.lastError ?? ""}>{s.state === "ok" ? "" : s.lastError ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Configuration (server)" icon={KeyRound} className="lg:col-span-1" bodyClassName="p-3">
          <ul className="space-y-1 text-xs">
            {Object.entries(data.config).map(([k, v]) => (
              <li key={k} className="flex items-center justify-between">
                <span>{k}</span>
                <span className={cn("inline-flex items-center gap-1", v ? "text-up" : "text-muted-foreground")}>
                  {v ? <CheckCircle2 className="h-3.5 w-3.5" /> : <CircleDashed className="h-3.5 w-3.5" />} {typeof v === "string" ? v : v ? "configured" : "not set"}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3 text-[11px] text-muted-foreground">Enabled chains: {data.chains.join(", ")}. Edit <code>.env</code> and restart to change keys or chains; see <code>.env.example</code>.</div>
        </Panel>
        <Preferences />
        <Panel title="Admin access" icon={KeyRound} bodyClassName="p-3 space-y-2">
          <p className="text-[11px] text-muted-foreground">Changing job schedules and running jobs on demand require the server&apos;s ADMIN_TOKEN (not needed in local development). Stored only in this browser tab&apos;s session storage.</p>
          <Input type="password" value={admin} onChange={(e) => saveAdmin(e.target.value)} placeholder="ADMIN_TOKEN" autoComplete="off" />
        </Panel>
      </div>

      <Panel title="Background jobs" info="Intervals are stored in the database. Each scheduler pass runs the jobs whose interval has elapsed, market data first. Each job holds a database lock and transient failures are retried once.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-xs">
            <thead className="text-[10px] uppercase text-muted-foreground"><tr className="border-b"><th className="px-3 py-2 text-left">Job</th><th className="text-center">Enabled</th><th className="text-right">Interval (s)</th><th className="text-right">Last run</th><th className="text-right">Last success</th><th className="text-left pl-4">Result</th><th className="px-3" /></tr></thead>
            <tbody>
              {data.jobs.map((j) => <JobRow key={`${j.name}:${j.intervalSeconds}`} j={j} headers={headers} onChange={() => mutate()} />)}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

function JobRow({ j, headers, onChange }: { j: Job; headers?: Record<string, string>; onChange: () => void }) {
  const [interval, setInterval_] = useState(String(j.intervalSeconds));
  const [busy, setBusy] = useState(false);
  const update = async (patch: { intervalSeconds?: number; enabled?: boolean }) => {
    try {
      await send("/api/settings", "PUT", { jobs: [{ id: j.name, ...patch }] }, headers);
      toast.success(`Updated ${j.label}`);
      onChange();
    } catch (e) { toast.error((e as Error).message); }
  };
  const run = async () => {
    setBusy(true);
    try {
      const r = await send<{ status: string; error?: string }>(`/api/jobs/${j.name}/run`, "POST", undefined, headers);
      if (r.status === "ok") toast.success(`${j.label} finished`);
      else toast.error(`${j.label}: ${r.status}${r.error ? `, ${r.error}` : ""}`);
      onChange();
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  const st = j.lastRun?.status;
  const stats = j.lastRun?.stats ? Object.entries(j.lastRun.stats).filter(([, v]) => typeof v === "number" || typeof v === "string").slice(0, 4).map(([k, v]) => `${k}: ${v}`).join(", ") : "";
  return (
    <tr className="border-b border-border/60 last:border-0">
      <td className="px-3 py-1.5">
        <Tip content={j.description}><span className="font-medium">{j.label}</span></Tip>
        <div className="font-mono text-[10px] text-muted-foreground">{j.name}</div>
      </td>
      <td className="text-center"><Switch checked={j.enabled} onCheckedChange={(v) => update({ enabled: v })} aria-label={`Enable ${j.label}`} /></td>
      <td className="text-right">
        <form onSubmit={(e) => { e.preventDefault(); const n = Number(interval); if (n >= 15) update({ intervalSeconds: n }); else toast.error("Minimum interval is 15 seconds"); }} className="flex items-center justify-end gap-1">
          <Input value={interval} onChange={(e) => setInterval_(e.target.value.replace(/\D/g, ""))} className="h-7 w-20 text-right text-xs" />
          {Number(interval) !== j.intervalSeconds && <Button size="icon" variant="ghost" type="submit" aria-label="Save interval"><Save /></Button>}
        </form>
        {j.intervalSeconds !== j.defaultInterval && <div className="text-[10px] text-muted-foreground">default {j.defaultInterval}</div>}
      </td>
      <td className="text-right">{fmtTimeAgo(j.lastRun?.startedAt)}</td>
      <td className="text-right">{fmtTimeAgo(j.lastSuccessAt)}</td>
      <td className="max-w-[300px] pl-4">
        {st && (
          <span className={cn("inline-flex items-center gap-1", st === "ok" ? "text-up" : st === "running" ? "text-info" : st === "skipped" ? "text-muted-foreground" : "text-down")}>
            {st === "ok" ? <CheckCircle2 className="h-3 w-3" /> : st === "running" ? <Loader2 className="h-3 w-3 animate-spin" /> : st === "skipped" ? <CircleDashed className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
            {st}
          </span>
        )}
        <div className="truncate text-[10px] text-muted-foreground" title={j.lastRun?.error ?? stats}>{j.lastRun?.error ?? stats}</div>
      </td>
      <td className="px-3 text-right">
        <Button size="xs" variant="outline" onClick={run} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Play />} Run</Button>
      </td>
    </tr>
  );
}

function Preferences() {
  const { data, mutate } = useApi<{ preferences: { telegramChatId?: string; email?: string } }>("/api/settings", { refreshInterval: 0 });
  if (!data) return <Panel title="Notification preferences" bodyClassName="p-3"><TableSkeleton rows={3} /></Panel>;
  return <PreferencesForm initial={data.preferences} onSaved={() => mutate()} />;
}

function PreferencesForm({ initial, onSaved }: { initial: { telegramChatId?: string; email?: string }; onSaved: () => void }) {
  const [p, setP] = useState({ telegramChatId: initial.telegramChatId ?? "", email: initial.email ?? "" });
  const save = async () => {
    try {
      await send("/api/settings", "PUT", { preferences: { telegramChatId: p.telegramChatId.trim(), email: p.email.trim() } });
      toast.success("Preferences saved");
      onSaved();
    } catch (e) { toast.error((e as Error).message); }
  };
  return (
    <Panel title="Notification preferences" bodyClassName="p-3 space-y-2.5">
      <div>
        <Label>Telegram chat ID</Label>
        <Input value={p.telegramChatId} onChange={(e) => setP({ ...p, telegramChatId: e.target.value })} placeholder="e.g. 123456789" />
        <p className="mt-1 text-[10.5px] text-muted-foreground">Message the configured bot first, then use your numeric chat ID. Used only for alerts you enable for Telegram.</p>
      </div>
      <div>
        <Label>Email (for future email alerts)</Label>
        <Input type="email" value={p.email} onChange={(e) => setP({ ...p, email: e.target.value })} placeholder="you@example.com" />
      </div>
      <Button size="sm" onClick={save}><Save /> Save</Button>
    </Panel>
  );
}

function Box({ label, value, sub, cls }: { label: string; value: React.ReactNode; sub?: React.ReactNode; cls?: string }) {
  return (
    <div className="panel px-3 py-2.5">
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={cn("mt-1 text-lg font-semibold", cls)}>{value}</div>
      {sub && <div className="mt-0.5 truncate text-[11px] text-muted-foreground">{sub}</div>}
    </div>
  );
}
