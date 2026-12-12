import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchJson, HttpError, withDeadline } from "@/server/http";

afterEach(() => vi.unstubAllGlobals());

describe("http deadline", () => {
  it("does not wait out a long Retry-After inside a deadline", async () => {
    const fetchMock = vi.fn(async () => new Response("slow down", { status: 429, headers: { "retry-after": "30" } }));
    vi.stubGlobal("fetch", fetchMock);
    const t0 = Date.now();
    await expect(withDeadline(5000, () => fetchJson("https://deadline-test.example/a"))).rejects.toBeInstanceOf(HttpError);
    expect(Date.now() - t0).toBeLessThan(2000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("still retries short waits when time allows", async () => {
    let n = 0;
    vi.stubGlobal("fetch", vi.fn(async () => (++n === 1 ? new Response("", { status: 429, headers: { "retry-after": "1" } }) : Response.json({ ok: true }))));
    await expect(withDeadline(10000, () => fetchJson("https://deadline-test.example/b"))).resolves.toEqual({ ok: true });
    expect(n).toBe(2);
  });
});
