// $TARSI launch tracker, built on our own MemeRadar deployment (read-only, no wallet, no keys).
// Records market cap, liquidity, holders, trading activity and risk signals to tracking/metrics.csv.
//
//   node launch/tarsi/tools/track.mjs <MINT_ADDRESS>                 one snapshot + report
//   node launch/tarsi/tools/track.mjs <MINT_ADDRESS> --every 300     snapshot every 5 min
//   MEMERADAR_URL=https://... to point at another deployment
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = process.env.MEMERADAR_URL ?? "https://meme-radar-six.vercel.app";
const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "tracking");
const [mint, ...rest] = process.argv.slice(2);
const every = rest.includes("--every") ? Number(rest[rest.indexOf("--every") + 1]) : 0;
if (!mint || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint)) {
  console.error("Usage: node track.mjs <SOLANA_MINT_ADDRESS> [--every SECONDS]");
  process.exit(1);
}
const csv = join(OUT_DIR, `metrics-${mint.slice(0, 8)}.csv`);
const COLS = ["time", "priceUsd", "marketCap", "fdv", "liquidityUsd", "bondingCurvePct", "holders", "top10HolderPct", "volume1h", "volume24h", "buys1h", "sells1h", "buys24h", "sells24h", "traders1h", "riskLevel", "riskScore", "dexId"];

async function call(path, init) {
  const r = await fetch(BASE + path, { ...init, headers: { "content-type": "application/json" } });
  const body = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, body };
}

async function snapshot() {
  let d = await call(`/api/tokens/solana/${mint}`);
  if (d.status === 404) {
    // Not tracked yet: the Risk Scanner verifies it on DEX data and starts tracking it.
    const scan = await call(`/api/risk/scan`, { method: "POST", body: JSON.stringify({ chainId: "solana", address: mint }) });
    if (!scan.ok) throw new Error(`scan failed (${scan.status}): ${scan.body?.error ?? JSON.stringify(scan.body).slice(0, 200)}`);
  } else {
    await call(`/api/tokens/solana/${mint}/refresh`, { method: "POST" }); // best effort, throttled server-side
  }
  d = await call(`/api/tokens/solana/${mint}`);
  if (!d.ok) throw new Error(`detail failed (${d.status})`);
  return d.body;
}

const fmt = (n, p = "$") => (n == null ? "–" : n >= 1e6 ? `${p}${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${p}${(n / 1e3).toFixed(1)}k` : `${p}${(+n).toFixed(2)}`);

function previous() {
  if (!existsSync(csv)) return null;
  const lines = readFileSync(csv, "utf8").trim().split("\n");
  if (lines.length < 2) return null;
  const v = lines.at(-1).split(",");
  return Object.fromEntries(COLS.map((c, i) => [c, v[i] === "" ? null : isNaN(+v[i]) ? v[i] : +v[i]]));
}

async function tick() {
  const d = await snapshot();
  const t = d.token;
  const row = { time: new Date().toISOString(), ...t, riskLevel: d.risk?.level ?? t.riskLevel, riskScore: d.risk?.score ?? t.riskScore };
  const prev = previous();
  mkdirSync(OUT_DIR, { recursive: true });
  if (!existsSync(csv)) appendFileSync(csv, COLS.join(",") + "\n");
  appendFileSync(csv, COLS.map((c) => (row[c] ?? "")).join(",") + "\n");

  const delta = (k) => (prev?.[k] != null && row[k] != null ? ` (${row[k] - prev[k] >= 0 ? "+" : ""}${k === "holders" ? row[k] - prev[k] : fmt(row[k] - prev[k])})` : "");
  const buySell = t.sells24h ? (t.buys24h / t.sells24h).toFixed(2) : "–";
  console.log(`\n=== ${t.name} ($${t.symbol}) · ${row.time} · ${d.stale === "fresh" ? "fresh data" : d.stale === "stale" ? "market data >30 min old" : "no market data yet"} ===`);
  console.log(`Market cap   ${fmt(t.marketCap ?? t.fdv)}${delta("marketCap")}`);
  console.log(`Liquidity    ${fmt(t.liquidityUsd)}${delta("liquidityUsd")}   venue: ${t.dexId ?? "–"}${t.bondingCurvePct != null ? `   curve: ${t.bondingCurvePct.toFixed(1)}%` : ""}`);
  console.log(`Holders      ${t.holders ?? "–"}${delta("holders")}   top-10 hold: ${t.top10HolderPct != null ? t.top10HolderPct.toFixed(1) + "%" : "–"}`);
  console.log(`Volume       1h ${fmt(t.volume1h)} · 24h ${fmt(t.volume24h)}   buys/sells 24h: ${t.buys24h ?? "–"}/${t.sells24h ?? "–"} (ratio ${buySell})`);
  console.log(`Risk         ${row.riskLevel ?? "–"} (${row.riskScore ?? "–"})`);
  for (const f of d.risk?.factors ?? []) console.log(`  ⚠ [${f.severity}] ${f.title}: ${f.detail}`);
  console.log(`Saved → ${csv}`);
}

await tick().catch((e) => { console.error("Snapshot failed:", e.message); process.exitCode = 1; });
if (every > 0) setInterval(() => tick().catch((e) => console.error("Snapshot failed:", e.message)), every * 1000);
