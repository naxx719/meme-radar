import { NextResponse, type NextRequest } from "next/server";

/**
 * Assigns each browser an anonymous random id (httpOnly cookie) so watchlists, alerts and
 * preferences are per-visitor without an auth system. Replace with real auth (e.g. Auth.js)
 * for multi-device accounts; the rest of the app only depends on currentUserId().
 */
const UID_COOKIE = "mr_uid";

export function proxy(request: NextRequest) {
  if (request.cookies.get(UID_COOKIE)?.value) return NextResponse.next();
  const id = crypto.randomUUID();
  request.cookies.set(UID_COOKIE, id);
  const res = NextResponse.next({ request: { headers: request.headers } });
  res.cookies.set(UID_COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 * 2 });
  return res;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
