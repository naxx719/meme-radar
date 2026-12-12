"use client";
import useSWR, { type SWRConfiguration } from "swr";

export class FetchError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new FetchError(res.status, body.error ?? `Request failed (${res.status})`);
  return body as T;
}

export async function send<T = unknown>(url: string, method: "POST" | "PUT" | "PATCH" | "DELETE", body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  const res = await fetch(url, { method, headers: { "content-type": "application/json", ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new FetchError(res.status, data.error ?? (data.issues ? data.issues.join("; ") : `Request failed (${res.status})`));
  return data as T;
}

/** SWR with sensible polling defaults for live market screens. */
export function useApi<T>(url: string | null, opts: SWRConfiguration = {}) {
  return useSWR<T>(url, fetcher, { refreshInterval: 30000, revalidateOnFocus: true, keepPreviousData: true, ...opts });
}

export function qs(params: Record<string, string | number | undefined | null | false>) {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "" && v !== false) s.set(k, String(v));
  const str = s.toString();
  return str ? `?${str}` : "";
}
