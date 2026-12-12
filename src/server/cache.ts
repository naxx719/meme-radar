import "server-only";
import Redis from "ioredis";
import { log } from "./log";

/**
 * Small cache abstraction: Redis when REDIS_URL is set (shared by web + worker),
 * otherwise an in-process Map. Used for provider responses that are expensive or
 * rate limited (OHLCV, CoinGecko id map, Reddit OAuth token).
 */
const mem = new Map<string, { v: string; exp: number }>();
let redis: Redis | null | undefined;

function client(): Redis | null {
  if (redis !== undefined) return redis;
  const url = process.env.REDIS_URL;
  if (!url) return (redis = null);
  try {
    redis = new Redis(url, { maxRetriesPerRequest: 1, lazyConnect: false, enableOfflineQueue: false });
    redis.on("error", (e) => log.warn("[cache] redis error:", e.message));
  } catch (e) {
    log.warn("[cache] redis unavailable, using memory:", (e as Error).message);
    redis = null;
  }
  return redis;
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const r = client();
  if (r && r.status === "ready") {
    try {
      const v = await r.get(key);
      return v ? (JSON.parse(v) as T) : null;
    } catch {
      /* fall through to memory */
    }
  }
  const e = mem.get(key);
  if (!e) return null;
  if (e.exp < Date.now()) {
    mem.delete(key);
    return null;
  }
  return JSON.parse(e.v) as T;
}

export async function cacheSet(key: string, value: unknown, ttlSeconds: number) {
  const v = JSON.stringify(value);
  const r = client();
  if (r && r.status === "ready") {
    try {
      await r.set(key, v, "EX", ttlSeconds);
      return;
    } catch {
      /* fall through */
    }
  }
  mem.set(key, { v, exp: Date.now() + ttlSeconds * 1000 });
  if (mem.size > 5000) {
    const now = Date.now();
    for (const [k, e] of mem) if (e.exp < now) mem.delete(k);
  }
}

export async function cached<T>(key: string, ttlSeconds: number, fn: () => Promise<T>): Promise<T> {
  const hit = await cacheGet<T>(key);
  if (hit !== null) return hit;
  const v = await fn();
  if (v !== null && v !== undefined) await cacheSet(key, v, ttlSeconds);
  return v;
}
