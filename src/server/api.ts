import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import { env } from "@/lib/env";
import { NoUserError } from "./user";
import { log } from "./log";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function json(data: unknown, init?: ResponseInit) {
  return new NextResponse(JSON.stringify(data, (_k, v) => (typeof v === "bigint" ? Number(v) : v)), {
    ...init,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...(init?.headers ?? {}) },
  });
}

type Handler<C> = (req: NextRequest, ctx: C) => Promise<Response>;

/** Wrap a route handler with consistent error responses. */
export function route<C = unknown>(fn: Handler<C>): Handler<C> {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (err) {
      if (err instanceof ApiError) return json({ error: err.message }, { status: err.status });
      if (err instanceof ZodError) return json({ error: "Invalid request", issues: err.issues.map((i) => `${i.path.join(".")}: ${i.message}`) }, { status: 400 });
      if (err instanceof NoUserError) return json({ error: "Visitor cookie missing; reload the page" }, { status: 401 });
      log.error(`[api] ${req.method} ${req.nextUrl.pathname}`, err);
      return json({ error: "Internal error" }, { status: 500 });
    }
  };
}

export function qNum(req: NextRequest, key: string): number | undefined {
  const v = req.nextUrl.searchParams.get(key);
  if (v === null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

export function qStr(req: NextRequest, key: string): string | null {
  const v = req.nextUrl.searchParams.get(key);
  return v === null || v === "" ? null : v;
}

/** Admin endpoints: ADMIN_TOKEN header, or localhost-only when no token is configured. */
export function requireAdmin(req: NextRequest) {
  const token = env().ADMIN_TOKEN;
  const given = req.headers.get("x-admin-token") ?? req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (token) {
    if (given !== token) throw new ApiError(401, "Admin token required");
    return;
  }
  // Without a token, admin actions are only available in development. (The Host header is
  // client-controlled, so it cannot be used to restrict access in production.)
  if (process.env.NODE_ENV === "production") throw new ApiError(403, "Set ADMIN_TOKEN to enable admin actions in production");
}
