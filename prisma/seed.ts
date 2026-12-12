/** Reference data seed: `npm run db:seed` (idempotent). */
import "dotenv/config";
import pg from "pg";
import { CHAINS } from "../src/lib/chains";

const enabled = new Set((process.env.ENABLED_CHAINS ?? "solana,ethereum,base,bsc").split(",").map((s) => s.trim()));
const client = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL });
await client.connect();
for (const c of CHAINS) {
  await client.query(
    `INSERT INTO "Chain" (id, name, "shortName", "isEvm", "evmChainId", "dexscreenerId", "geckoterminalId", "coingeckoId", "explorerUrl", "nativeSymbol", enabled)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     ON CONFLICT (id) DO UPDATE SET name=$2, "shortName"=$3, "isEvm"=$4, "evmChainId"=$5, "dexscreenerId"=$6, "geckoterminalId"=$7, "coingeckoId"=$8, "explorerUrl"=$9, "nativeSymbol"=$10, enabled=$11`,
    [c.id, c.name, c.shortName, c.isEvm, c.evmChainId ?? null, c.dexscreenerId, c.geckoterminalId, c.coingeckoId ?? null, c.explorerUrl, c.nativeSymbol, enabled.has(c.id)],
  );
}
console.log(`Seeded ${CHAINS.length} chains (enabled: ${[...enabled].join(", ")})`);
await client.end();
