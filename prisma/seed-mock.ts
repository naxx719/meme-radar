/**
 * DEVELOPMENT-ONLY mock data: `npm run db:seed:mock` (add `-- --clear` to only delete it).
 *
 * Creates clearly labelled fake tokens (isMock = true, names end in "[MOCK]", obviously fake
 * addresses) with synthetic price/liquidity/holder history and synthetic security reports, then runs
 * the real risk and trend engines over them. Mock tokens are hidden everywhere unless
 * ALLOW_MOCK_DATA=true, and every background job that calls external APIs skips them.
 * No mock social posts or news are created, so those feeds only ever show real data.
 */
import "dotenv/config";
import { prisma } from "../src/server/db";
import { ensureChains } from "../src/server/services/bootstrap";
import { assessToken, saveAssessment } from "../src/server/services/risk";
import { runTrendScores } from "../src/server/services/trend";
import { analyzeToken } from "../src/server/ai/tokenAnalysis";
import { llmStatus } from "../src/server/ai/provider";
import type { Prisma } from "../src/generated/prisma/client";

const clearOnly = process.argv.includes("--clear");

// Deterministic PRNG so repeated seeds look the same
let seed = 42;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const between = (a: number, b: number) => a + rnd() * (b - a);
const gauss = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());

type Profile = "healthy" | "pump" | "dump" | "rug" | "new" | "flat" | "honeypot";
const SPECS: { name: string; symbol: string; chain: string; profile: Profile; ageH: number; mcap: number }[] = [
  { name: "Mock Frog", symbol: "MFROG", chain: "solana", profile: "pump", ageH: 30, mcap: 4_200_000 },
  { name: "Mock Shiba Cousin", symbol: "MSHIB", chain: "ethereum", profile: "healthy", ageH: 160, mcap: 18_000_000 },
  { name: "Mock Based Cat", symbol: "MBCAT", chain: "base", profile: "pump", ageH: 9, mcap: 850_000 },
  { name: "Mock Moon Rocket", symbol: "MROCKET", chain: "bsc", profile: "honeypot", ageH: 5, mcap: 120_000 },
  { name: "Mock Penguin", symbol: "MPENG", chain: "solana", profile: "healthy", ageH: 150, mcap: 52_000_000 },
  { name: "Mock Wizard", symbol: "MWIZ", chain: "solana", profile: "new", ageH: 1.5, mcap: 95_000 },
  { name: "Mock Doge Classic", symbol: "MDOGEC", chain: "ethereum", profile: "dump", ageH: 120, mcap: 2_300_000 },
  { name: "Mock Hamster", symbol: "MHAM", chain: "base", profile: "flat", ageH: 140, mcap: 640_000 },
  { name: "Mock Rug Inu", symbol: "MRUG", chain: "bsc", profile: "rug", ageH: 40, mcap: 30_000 },
  { name: "Mock Gigachad", symbol: "MCHAD", chain: "solana", profile: "pump", ageH: 70, mcap: 9_800_000 },
  { name: "Mock Pepe Jr", symbol: "MPEPEJR", chain: "ethereum", profile: "new", ageH: 3, mcap: 410_000 },
  { name: "Mock Bonk Bros", symbol: "MBONKB", chain: "solana", profile: "dump", ageH: 90, mcap: 1_100_000 },
  { name: "Mock Turbo Snail", symbol: "MSNAIL", chain: "base", profile: "healthy", ageH: 100, mcap: 3_700_000 },
  { name: "Mock Laser Eyes", symbol: "MLASER", chain: "bsc", profile: "pump", ageH: 18, mcap: 1_900_000 },
  { name: "Mock Sleepy Sloth", symbol: "MSLOTH", chain: "solana", profile: "flat", ageH: 165, mcap: 260_000 },
  { name: "Mock Space Whale", symbol: "MWHALE", chain: "ethereum", profile: "rug", ageH: 12, mcap: 75_000 },
  { name: "Mock Tiny Dino", symbol: "MDINO", chain: "solana", profile: "new", ageH: 0.6, mcap: 38_000 },
  { name: "Mock Cyber Duck", symbol: "MDUCK", chain: "base", profile: "pump", ageH: 50, mcap: 6_400_000 },
];

function fakeAddress(chain: string, i: number) {
  if (chain === "solana") return `MockTkn${String(i).padStart(3, "2")}`.padEnd(44, "1"); // base58-valid, obviously fake
  return `0x${"0".repeat(36)}${(0xdea0 + i).toString(16)}`;
}

function series(p: Profile, n: number) {
  // Returns multiplicative price path of length n (oldest → newest), ending at 1.0
  const out: number[] = [];
  let x = 1;
  for (let k = 0; k < n; k++) {
    const t = k / Math.max(1, n - 1);
    let drift = 0;
    let vol = 0.012;
    if (p === "pump") drift = t > 0.85 ? 0.01 : 0.0015;
    if (p === "dump") drift = -0.0018;
    if (p === "healthy") drift = 0.0004;
    if (p === "new") { drift = 0.004; vol = 0.03; }
    if (p === "rug") drift = t > 0.9 ? -0.06 : 0.002;
    if (p === "honeypot") drift = 0.006;
    if (p === "flat") vol = 0.005;
    x *= Math.exp(drift + vol * gauss());
    out.push(x);
  }
  const last = out[out.length - 1];
  return out.map((v) => v / last);
}

async function main() {
  const deleted = await prisma.token.deleteMany({ where: { isMock: true } });
  console.log(`Removed ${deleted.count} existing mock tokens`);
  if (clearOnly) return;

  await ensureChains();
  const now = Date.now();
  const ids: string[] = [];

  for (const [i, s] of SPECS.entries()) {
    const address = fakeAddress(s.chain, i);
    const launchedAt = new Date(now - s.ageH * 3600000);
    const step = 5 * 60000;
    const n = Math.max(3, Math.floor((s.ageH * 3600000) / step));
    const path = series(s.profile, n);
    const supply = 1_000_000_000;
    const price = s.mcap / supply;
    const liqRatio = s.profile === "rug" ? 0.02 : s.profile === "new" ? 0.25 : between(0.05, 0.15);
    const liquidity = s.mcap * liqRatio;
    const vol24 = s.mcap * (s.profile === "pump" ? between(0.8, 2.5) : s.profile === "flat" ? 0.02 : between(0.1, 0.6));
    const vol1h = (vol24 / 24) * (s.profile === "pump" ? between(3, 6) : between(0.5, 1.5));
    const at = (msAgo: number) => path[Math.max(0, Math.min(n - 1, n - 1 - Math.round(msAgo / step)))];
    const chg = (msAgo: number) => (msAgo <= s.ageH * 3600000 ? (1 / at(msAgo) - 1) * 100 : null);
    const holders = s.profile === "new" ? Math.round(between(40, 300)) : Math.round(between(800, 25000));

    const token = await prisma.token.create({
      data: {
        chainId: s.chain,
        address,
        name: `${s.name} [MOCK]`,
        symbol: s.symbol,
        description: "Development mock token generated by prisma/seed-mock.ts. It does not exist on-chain.",
        isMock: true,
        verified: false,
        discoverySource: "mock-seed",
        discoveredAt: new Date(launchedAt.getTime() + 4 * 60000),
        launchedAt,
        primaryPairAddress: null,
        priceUsd: price,
        marketCap: s.mcap,
        fdv: s.mcap * (s.chain === "solana" ? 1 : between(1, 1.3)),
        liquidityUsd: liquidity,
        volume1h: vol1h,
        volume6h: vol24 / 3,
        volume24h: vol24,
        priceChange1h: chg(3600000),
        priceChange6h: chg(6 * 3600000),
        priceChange24h: chg(24 * 3600000),
        priceChange7d: s.ageH >= 168 ? chg(168 * 3600000) : null,
        buys24h: Math.round(vol24 / between(150, 400)),
        sells24h: Math.round(vol24 / between(180, 500)),
        holders,
        holdersCheckedAt: new Date(),
        marketSource: "mock",
        lastMarketUpdateAt: new Date(),
        priceAtDiscovery: price * path[0],
        marketCapAtDiscovery: s.mcap * path[0],
        initialLiquidity: liquidity * between(0.3, 0.8),
        socials: [{ type: "twitter", url: "https://x.com/example" }],
        websites: [{ label: "Website", url: "https://example.com" }],
        discoveries: { create: { source: "mock-seed" } },
      },
    });
    ids.push(token.id);

    const points: Prisma.TokenPricePointCreateManyInput[] = path.map((m, k) => ({
      tokenId: token.id,
      ts: new Date(now - (n - 1 - k) * step),
      priceUsd: price * m,
      marketCap: s.mcap * m,
      volume1h: vol1h * between(0.3, 1.4),
      source: "mock",
    }));
    for (let k = 0; k < points.length; k += 2000) await prisma.tokenPricePoint.createMany({ data: points.slice(k, k + 2000) });

    const liq: Prisma.TokenLiquidityPointCreateManyInput[] = [];
    for (let h = Math.floor(s.ageH); h >= 0; h--) {
      const rugged = s.profile === "rug" && h < s.ageH * 0.1;
      liq.push({ tokenId: token.id, ts: new Date(now - h * 3600000), liquidityUsd: rugged ? liquidity : liquidity * (s.profile === "rug" ? 12 : 1) * (1 - h / (s.ageH * 4)), source: "mock" });
    }
    await prisma.tokenLiquidityPoint.createMany({ data: liq });

    const top10 = s.profile === "rug" || s.profile === "honeypot" ? between(55, 85) : s.profile === "new" ? between(35, 60) : between(12, 30);
    const snaps: Prisma.TokenHolderSnapshotCreateManyInput[] = [];
    for (let h = Math.min(48, Math.floor(s.ageH)); h >= 0; h -= 6) snaps.push({ tokenId: token.id, ts: new Date(now - h * 3600000), holderCount: Math.round(holders * (1 - h / 200)), top10Pct: top10, topHolderPct: top10 / 3, source: "mock" });
    await prisma.tokenHolderSnapshot.createMany({ data: snaps });

    // Synthetic security report in the provider's own format, so the real normalisers run.
    if (s.chain === "solana") {
      await prisma.securityReport.create({
        data: { tokenId: token.id, provider: "geckoterminal", ok: true, data: { holders, top10Pct: top10, mintAuthority: s.profile === "rug", freezeAuthority: s.profile === "honeypot" || s.profile === "rug", gtScore: Math.round(between(20, 90)) } },
      });
    } else {
      const bad = s.profile === "honeypot" || s.profile === "rug";
      await prisma.securityReport.create({
        data: {
          tokenId: token.id,
          provider: "goplus",
          ok: true,
          data: {
            is_open_source: bad ? "0" : "1",
            is_proxy: "0",
            is_mintable: s.profile === "rug" ? "1" : "0",
            owner_address: bad ? "0x1111111111111111111111111111111111111111" : "0x0000000000000000000000000000000000000000",
            hidden_owner: "0",
            selfdestruct: "0",
            is_honeypot: s.profile === "honeypot" ? "1" : "0",
            cannot_sell_all: s.profile === "honeypot" ? "1" : "0",
            buy_tax: bad ? "0.05" : "0",
            sell_tax: s.profile === "honeypot" ? "0.99" : bad ? "0.15" : "0",
            transfer_pausable: "0",
            is_blacklisted: bad ? "1" : "0",
            holder_count: String(holders),
            holders: [{ address: "0x2222222222222222222222222222222222222222", percent: String(top10 / 300), is_locked: 0 }],
            lp_holders: [{ address: "0x000000000000000000000000000000000000dead", percent: bad ? "0.05" : "0.95", is_locked: 0 }],
          },
        },
      });
    }
    await prisma.token.update({ where: { id: token.id }, data: { securityCheckedAt: new Date() } });
  }

  const tokens = await prisma.token.findMany({ where: { id: { in: ids } } });
  for (const t of tokens) await saveAssessment(t, await assessToken(t));
  const trend = await runTrendScores();
  console.log(`Created ${tokens.length} mock tokens; risk assessed; trend scores: ${JSON.stringify(trend)}`);

  if (!llmStatus().enabled) {
    // Rule-based summaries only: never spend LLM calls on fake tokens.
    const fresh = await prisma.token.findMany({ where: { id: { in: ids } }, orderBy: { trendScore: { sort: "desc", nulls: "last" } }, take: 6 });
    for (const t of fresh) await analyzeToken(t, "manual");
    console.log(`Generated ${fresh.length} rule-based analyses`);
  }
  console.log("Set ALLOW_MOCK_DATA=true in .env to display mock tokens (they are labelled MOCK in the UI).");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
