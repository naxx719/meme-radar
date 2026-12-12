import "server-only";
import { cookies } from "next/headers";
import { prisma } from "./db";

const UID_COOKIE = "mr_uid";
const VALID = /^[0-9a-f-]{36}$/i;

export class NoUserError extends Error {}

/** Current anonymous user id (created by src/proxy.ts) — upserted lazily. */
export async function currentUserId(): Promise<string> {
  const id = (await cookies()).get(UID_COOKIE)?.value;
  if (!id || !VALID.test(id)) throw new NoUserError("Missing visitor id cookie");
  await prisma.user.upsert({ where: { id }, create: { id }, update: { lastSeenAt: new Date() } });
  return id;
}
