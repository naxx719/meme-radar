# MemeRadar

A research terminal for memecoins: early discovery across chains, live market data, social attention, news, transparent trend scores, explainable risk detection and AI-assisted briefings.

> **Research tool only.** MemeRadar never trades, never connects a wallet, never stores private keys and never signs anything. Risk labels describe *detected* signals and never mean a token is safe. Nothing in the app is financial advice, and no part of it predicts prices.

---

## Contents

1. [Features](#features)
2. [Quick start](#quick-start)
3. [Configuration and API keys](#configuration-and-api-keys)
4. [Architecture](#architecture)
5. [Background jobs](#background-jobs)
6. [Scoring and risk methodology](#scoring-and-risk-methodology)
7. [AI analysis](#ai-analysis)
8. [Data integrity rules](#data-integrity-rules)
9. [Testing](#testing)
10. [Deployment](#deployment)
11. [Limitations and provider notes](#limitations-and-provider-notes)

---

## Features

| Page | What it shows |
| --- | --- |
| **Dashboard** | Trending tokens (trend score), just discovered, recently created, unusual attention, gainers and losers (with a liquidity and volume floor), most discussed, highest volume, deepest liquidity, market-cap milestones, active high-risk tokens, and source health. Refreshes every 20 s, with live price ticks over Server-Sent Events. |
| **New Launches** | Tokens first seen by discovery, filterable by chain, age, liquidity, market cap, volume and risk label, in table or card view. Shows initial liquidity, discovery source(s) and a 24 h sparkline. |
| **Trending Early** | Ranked by a 0–100 attention score. Each token expands into its score components, data coverage and penalty flags. |
| **Social Intelligence** | Mention timeline by platform, sentiment split, fastest-growing attention, emerging unresolved cashtags, most-mentioned tokens with growth and unique authors, and a live feed with duplicate and spam markers. |
| **News** | Categorised (launches, listings, migrations, partnerships, community, security incidents, regulatory, market trends), de-duplicated across outlets, with source credibility and misleading-report flags. Optional AI summaries are labelled as such. |
| **Risk Scanner** | Paste any contract address. It is verified on DEX data, tracked, scanned by security providers and scored. Also lists every assessed token by label with its top warnings. |
| **Watchlist** | Multiple lists, entry price and amount for hypothetical P&L, alert rules (new token, volume spike, liquidity drop, market-cap milestone, price change, social spike, news, risk warning, large-holder movement) and a notification centre. |
| **Token Explorer** | All tracked tokens, sortable, filterable and paginated, in table or card view. |
| **Token page** | Candles (GeckoTerminal OHLCV) with a fallback to recorded history, market metrics, data freshness, risk factors with sources and the checks performed, AI/rules briefing with FACT / ESTIMATE / INTERPRETATION tags, trend breakdown, mention timeline and posts, linked news, security providers, holder snapshots, pools and discovery history. |
| **Settings** | Last success and last error per source, background job schedules (edit interval, enable/disable, run now), which server keys are present (never their values), and notification preferences. |

---

## Quick start

Requirements: **Node 20+** (tested on 22), **PostgreSQL 14+**. Redis is optional.

```bash
npm install                      # also runs `prisma generate`
cp .env.example .env             # then edit DATABASE_URL and any keys you have
npm run db:migrate               # apply migrations (use db:migrate:dev while developing the schema)
npm run db:seed                  # chain reference data
```

Run the web app and the worker in two terminals:

```bash
npm run dev                      # http://localhost:3000
npm run worker                   # schedules and runs every background job
```

With no API keys at all, DexScreener, GeckoTerminal, CoinGecko (public), GoPlus (public), RugCheck, Honeypot.is and the RSS feeds still work. Discovery starts within a minute of the worker starting.

### Development mock data (optional)

To see the UI populated without network access:

```bash
npm run db:seed:mock             # 18 fake tokens with synthetic history; real risk/trend engines run on them
# then set ALLOW_MOCK_DATA="true" in .env and restart the web app
npm run db:seed:mock -- --clear  # remove them again
```

Mock tokens:
- are flagged `isMock` in the database and show a **MOCK** badge everywhere;
- use obviously fake addresses (`0x000…dea0`, `MockTkn…`);
- are hidden unless `ALLOW_MOCK_DATA=true`;
- are skipped by every job that calls an external API, by alerts and by AI analysis.

No mock social posts or news are created.

### One job on demand

```bash
npm run job -- discovery.dexscreener
npm run job -- list              # list job names
```

---

## Configuration and API keys

Every variable is documented in [`.env.example`](.env.example), including where to obtain each key. All configuration is **server-side only**:
- no variable uses the `NEXT_PUBLIC_` prefix;
- server modules import `server-only`, so they cannot be bundled for the browser;
- the Settings page shows only whether a key is present.

| Source | Key | Needed for |
| --- | --- | --- |
| DexScreener | none | Discovery (profiles, boosts), market data, pair verification, scanner |
| GeckoTerminal | none | New pools per chain, OHLCV candles, holder info |
| CoinGecko | optional `COINGECKO_API_KEY` | Meme category data and verified 7 d change (public tier works, slower) |
| Birdeye | `BIRDEYE_API_KEY` | Solana new listings and holder counts |
| GoPlus | optional `GOPLUS_ACCESS_TOKEN` | EVM and Solana contract security |
| RugCheck | none | Solana report summaries |
| Honeypot.is | optional | EVM buy/sell simulation (ETH, Base, BSC) |
| Reddit | `REDDIT_CLIENT_ID` / `SECRET` | Posts and comments in configured subreddits (app-only OAuth) |
| X | `X_BEARER_TOKEN` | Recent search (paid API tier) |
| YouTube | `YOUTUBE_API_KEY` | Recent videos (quota-aware; keep ≥ 30 min interval) |
| Telegram | `TELEGRAM_BOT_TOKEN` | Public channels or groups the bot was added to; alert delivery |
| Discord | `DISCORD_BOT_TOKEN` + `DISCORD_CHANNEL_IDS` | Channels the bot is permitted to read |
| CryptoPanic | `CRYPTOPANIC_API_KEY` | Aggregated news |
| Anthropic | `ANTHROPIC_API_KEY` | AI briefings, news summaries, sentiment refinement |

Security-relevant settings:

- **`ADMIN_TOKEN`**: required in production for running jobs and changing schedules. Without it, admin actions are disabled when `NODE_ENV=production`.
- **`CRON_SECRET`**: protects `/api/cron` for serverless schedulers.

---

## Architecture

```
┌──────────────┐   SWR + SSE    ┌──────────────────────────────┐
│  Next.js UI  │ ◄────────────► │  Route handlers (src/app/api) │
│  (React 19)  │                │  queries.ts · zod validation  │
└──────────────┘                └──────────────┬───────────────┘
                                               │ Prisma (pg adapter)
┌──────────────────────────┐                   ▼
│ Worker (src/worker)      │        ┌─────────────────────┐
│  scheduler loop, 5 s tick│ ─────► │     PostgreSQL      │
│  per-job advisory locks  │        └─────────────────────┘
│  jobs/registry.ts        │                   ▲
└────────────┬─────────────┘                   │ cache (optional)
             │ providers/* (rate-limited HTTP) │      Redis
             ▼                                 │
   DexScreener · GeckoTerminal · CoinGecko · Birdeye · GoPlus · RugCheck
   Honeypot.is · Reddit · X · YouTube · Telegram · Discord · RSS · CryptoPanic · Anthropic
```

```
src/
  app/                    pages (one folder per route) and API route handlers
  components/             ui primitives, shell, token widgets, charts, detail panels
  lib/                    client-safe helpers: formatting, chains, address validation, P&L
  server/
    providers/            one module per external API: fetch + normalise only
    analysis/             pure, unit-tested logic: risk, trend, spam, mentions, news, sentiment
    services/             orchestration: discovery, market, security, social, news, alerts
    ai/                   Anthropic provider, schemas, token analysis, news and sentiment
    jobs/                 registry and runner (locks, run log, stale-run recovery)
    http.ts               fetch with per-host token buckets, retries, Retry-After, secret redaction
  worker/                 long-running scheduler and single-job CLI
prisma/                   schema, migrations, seeds
tests/                    vitest suites and recorded provider fixtures
```

Key design decisions:

- **Deduplication.** Addresses are normalised per chain family: EVM lowercased, Solana base58 case-sensitive and length-checked. Tokens are unique on `(chainId, address)`. A candidate is only tracked once a DEX provider returns a pair for it (`verified`). Every source that sees the token is recorded as a `DiscoveryEvent`.
- **No overwriting with missing data.** Snapshot upserts keep the previous value when a provider omits a field, so one provider's gaps never blank another's data.
- **Source health.** Every provider call goes through `withSource()`, which records last success, last error, consecutive failures and item counts. The UI shows this per source.
- **Live updates.** `/api/stream` (SSE) pushes price ticks for the tokens on screen and new notifications. The UI otherwise polls with SWR.
- **Users.** There is no login yet. Each browser gets an anonymous, httpOnly `mr_uid` cookie that owns its watchlists, alerts and preferences. The data model is ready for real authentication.

---

## Background jobs

The worker (`npm run worker`) ticks every 5 seconds and runs due jobs, at most 4 at a time.

- **Locking.** Each job takes a PostgreSQL advisory lock on a dedicated connection, so several worker replicas never run the same job twice.
- **Run log.** Runs are written to `JobRun`. Stale "running" rows are recovered on start, and old rows are pruned.
- **Schedules.** Intervals live in `JobConfig` and can be edited live in **Settings**. `JOB_INTERVAL_<NAME>` env variables seed the defaults.

| Job | Default | Purpose |
| --- | --- | --- |
| `discovery.dexscreener` | 60 s | Latest token profiles and boosts, verified via pairs |
| `discovery.geckoterminal` | 120 s | Newest pools per enabled chain |
| `discovery.birdeye` | 300 s | New Solana listings (key) |
| `discovery.social` | 300 s | Untracked cashtags mentioned by ≥ 3 distinct authors, searched on DexScreener |
| `market.update` | 60 s | Prices, liquidity, volume. Hot tokens every run, others less often, dormant ones rarely |
| `market.coingecko` | 900 s | Meme category and verified 7 d change |
| `market.holders` | 300 s | Holder counts and distribution |
| `security.scan` | 300 s | GoPlus / RugCheck / Honeypot.is |
| `risk.assess` | 120 s | Recompute risk when inputs changed |
| `trend.compute` | 120 s | Trend scores |
| `social.*` | 120–1800 s | Reddit, X, YouTube, Telegram, Discord |
| `news.rss`, `news.cryptopanic` | 600 s | News ingestion |
| `ai.analyze`, `ai.news`, `ai.sentiment` | 900–1800 s | AI briefings, summaries, sentiment refinement |
| `alerts.evaluate` | 60 s | Evaluate alert rules, deliver notifications |

HTTP calls use per-host token buckets sized to each provider's published limits, exponential backoff with jitter, and `Retry-After` handling. API keys are redacted from logged URLs.

---

## Scoring and risk methodology

### Trend score (0–100, attention, not quality)

| Component | Max | Input |
| --- | --- | --- |
| Mention acceleration | 25 | Genuine mentions in the last 1 h vs. the previous 23 h hourly average; full credit needs ~5 mentions |
| Unique-author growth | 15 | Distinct authors in the last 1 h vs. baseline |
| Source diversity | 10 | Number of independent platforms in 24 h |
| Volume acceleration | 20 | 1 h volume vs. previous 23 h average; full credit needs ~$10k in the hour |
| Liquidity growth | 10 | Change over ~6 h |
| Holder growth | 10 | Change over 24 h |
| Price movement | 10 | 1 h change, capped at +50 % (deliberately low weight) |

Penalties and flags:
- Social points are reduced in proportion to the share of mentions filtered as spam or duplicates (when that share exceeds 30 %).
- Volume above 50× liquidity is flagged as possible wash trading, and volume points are cut by 60 %.
- Liquidity under $5k halves the score.
- Missing inputs score **zero** and lower the reported coverage. They are never estimated.

### Spam and duplicate handling

Each post gets:
- a normalised content hash;
- word-shingle Jaccard similarity against recent posts (≥ 0.7 counts as a near-duplicate);
- a heuristic spam score covering near-duplicates, cashtag stuffing, promotional or scam phrasing, account age, follower count (where the platform provides them), the author's posting rate, and all-caps text.

Spam or duplicate mentions are kept for transparency but excluded from counts.

Mentions resolve to a token only:
- by **contract address**; or
- by a **cashtag** that maps to exactly one tracked token with meaningful liquidity.

Ambiguous or very common tickers stay unresolved.

### Risk labels

`Low detected risk` · `Moderate detected risk` · `High detected risk` · `Insufficient data`

The engine (`src/server/analysis/risk.ts`) evaluates six groups:
- market structure;
- liquidity history (drops, rug patterns);
- contract security (honeypot, taxes, mint or freeze authority, blacklist, proxy, hidden owner, pausable transfers, LP lock);
- holder concentration (excluding LP, burn and locked addresses where providers tag them);
- social spam;
- impersonation of well-known tokens.

Every factor carries a severity, a plain-language explanation and its data source. A token is only labelled **Low** when market data *and* contract-security or holder data were available. Otherwise it is **Insufficient data**. Even then the explanation states that low detected risk is not a guarantee of safety. Third-party scores are recorded as inputs, never used as a verdict.

---

## AI analysis

`src/server/ai/` uses the official Anthropic TypeScript SDK with structured JSON output validated by zod.

**Auditable input.** The model receives only a facts object assembled from the database: market, risk factors, trend components, recent posts, news and data gaps. That exact input is stored with each analysis.

**Statement tags.** Every output statement is tagged:
- **FACT**: from the data, with references; a FACT without references is downgraded to INTERPRETATION;
- **ESTIMATE**: derived or approximate;
- **INTERPRETATION**: opinion.

**Constraints.** The system prompt forbids price predictions, recommendations and safety claims. Refusals and truncated outputs are detected and handled.

**Without a key.** If no key is set, or `LLM_PROVIDER=none`, a deterministic rule-based briefing is produced from the same facts and is labelled "not AI-generated".

**Cost.** On-demand analysis is rate-limited per token. Scheduled analysis skips tokens whose facts haven't changed.

---

## Data integrity rules

- Values a provider doesn't supply are shown as **—**, never invented. Examples: 7 d change is only shown from CoinGecko or ≥ 7 days of recorded history; holders only from providers that report them.
- Every token shows when its market data was last updated and by which source. Data older than 30 minutes is marked **stale**.
- Charts use provider OHLCV when available. Otherwise they say so and show MemeRadar's own recorded history.
- Mock data exists only behind `ALLOW_MOCK_DATA` and is always labelled.
- Social collection uses official APIs and only public or permitted channels. No scraping, no bypassing authentication or paywalls, no private communities.

---

## Testing

```bash
npm test            # vitest: risk engine, trend score, mention resolution, spam/near-duplicate detection,
                    # provider normalisers (recorded fixtures), news categorisation/dedupe, formatting, P&L
npm run typecheck
npm run lint
npm run build
```

---

## Deployment

**Option A: long-running worker (recommended).** Deploy the Next.js app (`npm run build && npm run start`) and a separate process running `npm run worker` against the same `DATABASE_URL`. Run `npm run db:migrate` on release. Docker, Fly.io, Railway and Render all work. Several worker replicas are safe because of the advisory locks.

**Option B: Vercel (serverless, used for the hosted version).**
- `vercel.json` sets the build command to `npm run vercel-build`, which runs `prisma generate`, then `prisma migrate deploy`, then the chain seed, then `next build`. Every deploy applies new migrations automatically.
- Background jobs run through `GET /api/cron`. Each call runs whatever jobs are due for about 50 seconds; jobs left over run on the next call.
- Vercel's free (Hobby) plan only allows **one cron per day**. `vercel.json` registers a daily call as a backup, and a free external scheduler (for example cron-job.org) calls `https://<your-domain>/api/cron` every minute with the header `Authorization: Bearer <CRON_SECRET>`.
- Use a **direct** (non-pooled) PostgreSQL connection string for `DATABASE_URL`. Job locking uses session advisory locks, which transaction-mode poolers break. Each serverless instance keeps a small pool (`DB_POOL_MAX`, default 3 on Vercel).
- The live-update stream closes every ~50 s and the browser reconnects automatically.

In production, also:
- set `ADMIN_TOKEN` and `CRON_SECRET`;
- keep `ALLOW_MOCK_DATA="false"`;
- point `REDIS_URL` at a shared Redis if you run several web instances.

---

## Limitations and provider notes

- **Provider coverage varies.** Holder counts, LP-lock data and honeypot simulation aren't available for every chain or token. The risk engine reports which checks had data.
- **X API** recent search requires a paid tier. Without it the X source shows as *not configured*.
- **Telegram and Discord bots** only see chats they were explicitly added to and permitted in.
- **Rate limits.** Free tiers (GeckoTerminal ≈ 30 req/min, CoinGecko public, YouTube quota) bound how many tokens can be refreshed per minute. The market job prioritises hot tokens.
- **Email alerts** are designed into the notifier interface but not wired to a provider yet. Web and Telegram delivery work.
- **Sentiment** uses a lexicon unless AI refinement is enabled. Treat it as approximate.
- **Authentication** is cookie-based and anonymous. Add a real auth provider before multi-user production use.
