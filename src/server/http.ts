import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import { sleep } from "@/lib/utils";
import { log } from "./log";

export class HttpError extends Error {
  constructor(
    public status: number,
    public url: string,
    public body: string,
  ) {
    super(`HTTP ${status} for ${redact(url)}${body ? `: ${body.slice(0, 200)}` : ""}`);
  }
}

/** Strip secrets that some APIs require in the query string (YouTube key, CryptoPanic token). */
export function redact(url: string): string {
  return url.replace(/([?&](?:key|auth_token|api_key|token)=)[^&]+/gi, "$1***");
}

/**
 * Per-host token bucket so jobs stay inside documented provider rate limits.
 * Limits are requests per minute and apply per process (web and worker separately).
 */
const HOST_LIMITS: Record<string, number> = {
  "api.dexscreener.com": 250, // 300/min for pair endpoints, 60/min for profile endpoints (we call those rarely)
  "api.geckoterminal.com": 25, // ~30/min public
  "lite-api.jup.ag": 50, // free tier ~60/min
  "api.jup.ag": 50,
  "www.youtube.com": 20,
  "api.coingecko.com": 25,
  "pro-api.coingecko.com": 250,
  "public-api.birdeye.so": 50,
  "api.gopluslabs.io": 25,
  "api.rugcheck.xyz": 30,
  "api.honeypot.is": 30,
  "oauth.reddit.com": 60, // 100 QPM per OAuth client
  "www.reddit.com": 10,
  "api.x.com": 30,
  "www.googleapis.com": 30,
  "api.telegram.org": 30,
  "discord.com": 30,
  "cryptopanic.com": 10,
};

/**
 * Optional wall-clock deadline for everything an async call chain fetches. Serverless routes
 * (visitor tick, cron) set one so a provider's long Retry-After or an empty rate-limit bucket
 * makes the request fail fast instead of sleeping past the function's time limit. The job then
 * records the provider as degraded and the next run tries again.
 */
const deadline = new AsyncLocalStorage<number>();

export function withDeadline<T>(ms: number, fn: () => Promise<T>): Promise<T> {
  const outer = deadline.getStore();
  const at = Math.min(Date.now() + ms, outer ?? Infinity);
  return deadline.run(at, fn);
}

/** Milliseconds left in the current time budget (Infinity outside one). */
export function timeLeftMs(): number {
  const at = deadline.getStore();
  return at === undefined ? Infinity : at - Date.now();
}

export class DeadlineError extends Error {
  constructor(host: string) {
    super(`Time budget exhausted before a request to ${host} could be made; will retry next run`);
  }
}

/** Throws if waiting `ms` would pass the current deadline; returns time left (or Infinity). */
function checkBudget(host: string, ms = 0): number {
  const at = deadline.getStore();
  if (at === undefined) return Infinity;
  const left = at - Date.now();
  if (left - ms < 1000) throw new DeadlineError(host);
  return left;
}

const buckets = new Map<string, { tokens: number; last: number; perMin: number }>();

async function takeToken(host: string) {
  const perMin = HOST_LIMITS[host] ?? 60;
  let b = buckets.get(host);
  if (!b) {
    b = { tokens: Math.min(perMin, 10), last: Date.now(), perMin };
    buckets.set(host, b);
  }
  for (;;) {
    const now = Date.now();
    b.tokens = Math.min(b.perMin, b.tokens + ((now - b.last) / 60000) * b.perMin);
    b.last = now;
    if (b.tokens >= 1) {
      b.tokens -= 1;
      return;
    }
    const wait = Math.ceil(((1 - b.tokens) / b.perMin) * 60000);
    checkBudget(host, wait);
    await sleep(wait);
  }
}

export interface FetchOptions extends Omit<RequestInit, "body"> {
  body?: BodyInit | null;
  timeoutMs?: number;
  retries?: number;
  /** Treat 404 as "no data" and return null instead of throwing. */
  allow404?: boolean;
}

async function doFetch(url: string, opts: FetchOptions): Promise<Response> {
  const { timeoutMs = 15000, retries = 3, allow404: _a, ...init } = opts;
  const host = new URL(url).host;
  let attempt = 0;
  for (;;) {
    await takeToken(host);
    const left = checkBudget(host);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), Math.min(timeoutMs, left - 500));
    try {
      const res = await fetch(url, {
        ...init,
        signal: ctrl.signal,
        headers: { "user-agent": "memeradar/0.1 (+research dashboard)", ...(init.headers ?? {}) },
        cache: "no-store",
      });
      if ((res.status === 429 || res.status >= 500) && attempt < retries) {
        const ra = Number(res.headers.get("retry-after"));
        const wait = Number.isFinite(ra) && ra > 0 ? Math.min(ra * 1000, 60000) : backoff(attempt);
        await res.body?.cancel().catch(() => {});
        if (deadline.getStore() !== undefined && deadline.getStore()! - Date.now() - wait < 1000) {
          // No time to wait out the limit here: hand the error status back to the caller.
          return new Response(null, { status: res.status, statusText: res.statusText });
        }
        log.warn(`[http] ${res.status} from ${host}, retry ${attempt + 1}/${retries} in ${wait}ms`);
        await sleep(wait);
        attempt++;
        continue;
      }
      return res;
    } catch (err) {
      if (err instanceof DeadlineError) throw err;
      if (attempt >= retries || deadline.getStore() !== undefined && deadline.getStore()! - Date.now() < 3000) throw err instanceof Error ? new Error(`${redact(url)}: ${err.message}`) : err;
      const wait = backoff(attempt);
      log.warn(`[http] network error for ${host} (${(err as Error).message}), retry in ${wait}ms`);
      await sleep(wait);
      attempt++;
    } finally {
      clearTimeout(timer);
    }
  }
}

function backoff(attempt: number) {
  return Math.min(30000, 1000 * 2 ** attempt) + Math.floor(Math.random() * 500);
}

export async function fetchJson<T = unknown>(url: string, opts: FetchOptions = {}): Promise<T | null> {
  const res = await doFetch(url, { ...opts, headers: { accept: "application/json", ...(opts.headers ?? {}) } });
  if (res.status === 404 && opts.allow404) return null;
  if (!res.ok) throw new HttpError(res.status, url, await res.text().catch(() => ""));
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`Invalid JSON from ${redact(url)}`);
  }
}

export async function fetchText(url: string, opts: FetchOptions = {}): Promise<string> {
  const res = await doFetch(url, opts);
  if (!res.ok) throw new HttpError(res.status, url, await res.text().catch(() => ""));
  return res.text();
}
