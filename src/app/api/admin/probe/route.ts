import type { NextRequest } from "next/server";
import { json, requireAdmin, route } from "@/server/api";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Admin-only connectivity check: which public provider endpoints answer from this deployment.
 * Sends no credentials. Used to decide which integrations can work without API keys.
 */
const TARGETS: Record<string, string> = {
  jupiterLiteRecent: "https://lite-api.jup.ag/tokens/v2/recent",
  jupiterApiRecent: "https://api.jup.ag/tokens/v2/recent",
  jupiterLitePrice: "https://lite-api.jup.ag/price/v3?ids=So11111111111111111111111111111111111111112",
  jupiterLiteSearch: "https://lite-api.jup.ag/tokens/v2/search?query=bonk",
  gtSolanaDexes: "https://api.geckoterminal.com/api/v2/networks/solana/dexes?page=1",
  gtPumpFunPools: "https://api.geckoterminal.com/api/v2/networks/solana/dexes/pump-fun/pools?sort=h24_tx_count_desc",
  gtPumpswapPools: "https://api.geckoterminal.com/api/v2/networks/solana/dexes/pumpswap/pools?sort=h24_tx_count_desc",
  dsProfiles: "https://api.dexscreener.com/token-profiles/latest/v1",
  dsCommunityTakeovers: "https://api.dexscreener.com/community-takeovers/latest/v1",
  redditRss: "https://www.reddit.com/r/solana/new/.rss",
  redditJson: "https://www.reddit.com/r/solana/new.json?limit=5",
  youtubeRss: "https://www.youtube.com/feeds/videos.xml?channel_id=UCqK_GSMbpiV8spgD3ZGloSw",
  telegramPreview: "https://t.me/s/durov",
  bluesky: "https://public.api.bsky.app/xrpc/app.bsky.feed.searchPosts?q=memecoin&limit=5",
  rugcheck: "https://api.rugcheck.xyz/v1/stats/recent",
};

export const GET = route(async (req: NextRequest) => {
  requireAdmin(req);
  const out: Record<string, unknown> = {};
  await Promise.all(
    Object.entries(TARGETS).map(async ([k, url]) => {
      const t0 = Date.now();
      try {
        const res = await fetch(url, { headers: { "user-agent": "memeradar/0.1 (+research dashboard)", accept: "application/json, application/xml, text/html;q=0.8" }, signal: AbortSignal.timeout(10000), cache: "no-store" });
        const text = await res.text();
        let shape: unknown = undefined;
        try {
          const j = JSON.parse(text);
          shape = Array.isArray(j) ? { array: j.length, firstKeys: j[0] && typeof j[0] === "object" ? Object.keys(j[0]).slice(0, 40) : undefined, first: j[0] } : { keys: Object.keys(j).slice(0, 20) };
        } catch {}
        out[k] = { status: res.status, ms: Date.now() - t0, bytes: text.length, shape, sample: shape ? undefined : text.slice(0, 300) };
      } catch (e) {
        out[k] = { error: (e as Error).message, ms: Date.now() - t0 };
      }
    }),
  );
  return json(out);
});
