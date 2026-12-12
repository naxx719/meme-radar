-- CreateEnum
CREATE TYPE "TokenStatus" AS ENUM ('ACTIVE', 'DORMANT');

-- CreateEnum
CREATE TYPE "RiskLevel" AS ENUM ('LOW', 'MODERATE', 'HIGH', 'INSUFFICIENT_DATA');

-- CreateEnum
CREATE TYPE "SocialSource" AS ENUM ('X', 'REDDIT', 'YOUTUBE', 'TELEGRAM', 'DISCORD', 'NEWS');

-- CreateEnum
CREATE TYPE "MentionMatch" AS ENUM ('ADDRESS', 'CASHTAG', 'UNRESOLVED');

-- CreateEnum
CREATE TYPE "NewsCategory" AS ENUM ('NEW_LAUNCH', 'EXCHANGE_LISTING', 'TOKEN_MIGRATION', 'PARTNERSHIP', 'COMMUNITY', 'SECURITY_INCIDENT', 'REGULATORY', 'MARKET_TRENDS');

-- CreateEnum
CREATE TYPE "AnalysisStatus" AS ENUM ('OK', 'FAILED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "AlertType" AS ENUM ('NEW_TOKEN', 'VOLUME_SPIKE', 'LIQUIDITY_DROP', 'MCAP_MILESTONE', 'PRICE_CHANGE', 'SOCIAL_SPIKE', 'NEWS', 'RISK_WARNING', 'WHALE_MOVEMENT');

-- CreateTable
CREATE TABLE "Chain" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shortName" TEXT NOT NULL,
    "isEvm" BOOLEAN NOT NULL,
    "evmChainId" INTEGER,
    "dexscreenerId" TEXT NOT NULL,
    "geckoterminalId" TEXT NOT NULL,
    "coingeckoId" TEXT,
    "explorerUrl" TEXT NOT NULL,
    "nativeSymbol" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Chain_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Token" (
    "id" TEXT NOT NULL,
    "chainId" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "logoUrl" TEXT,
    "description" TEXT,
    "websites" JSONB,
    "socials" JSONB,
    "coingeckoId" TEXT,
    "status" "TokenStatus" NOT NULL DEFAULT 'ACTIVE',
    "isMock" BOOLEAN NOT NULL DEFAULT false,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "discoveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "discoverySource" TEXT NOT NULL,
    "launchedAt" TIMESTAMP(3),
    "primaryPairAddress" TEXT,
    "dexId" TEXT,
    "priceUsd" DOUBLE PRECISION,
    "marketCap" DOUBLE PRECISION,
    "fdv" DOUBLE PRECISION,
    "liquidityUsd" DOUBLE PRECISION,
    "volume1h" DOUBLE PRECISION,
    "volume6h" DOUBLE PRECISION,
    "volume24h" DOUBLE PRECISION,
    "priceChange1h" DOUBLE PRECISION,
    "priceChange6h" DOUBLE PRECISION,
    "priceChange24h" DOUBLE PRECISION,
    "priceChange7d" DOUBLE PRECISION,
    "buys24h" INTEGER,
    "sells24h" INTEGER,
    "buys1h" INTEGER,
    "sells1h" INTEGER,
    "holders" INTEGER,
    "marketSource" TEXT,
    "lastMarketUpdateAt" TIMESTAMP(3),
    "priceAtDiscovery" DOUBLE PRECISION,
    "marketCapAtDiscovery" DOUBLE PRECISION,
    "initialLiquidity" DOUBLE PRECISION,
    "trendScore" DOUBLE PRECISION,
    "trendUpdatedAt" TIMESTAMP(3),
    "riskLevel" "RiskLevel",
    "riskScore" INTEGER,
    "riskUpdatedAt" TIMESTAMP(3),
    "securityCheckedAt" TIMESTAMP(3),
    "holdersCheckedAt" TIMESTAMP(3),
    "lastAnalyzedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Token_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pair" (
    "id" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "chainId" TEXT NOT NULL,
    "pairAddress" TEXT NOT NULL,
    "dexId" TEXT,
    "quoteSymbol" TEXT,
    "url" TEXT,
    "liquidityUsd" DOUBLE PRECISION,
    "volume24h" DOUBLE PRECISION,
    "pairCreatedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pair_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscoveryEvent" (
    "id" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "discoveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "detail" JSONB,

    CONSTRAINT "DiscoveryEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TokenPricePoint" (
    "id" BIGSERIAL NOT NULL,
    "tokenId" TEXT NOT NULL,
    "ts" TIMESTAMP(3) NOT NULL,
    "priceUsd" DOUBLE PRECISION NOT NULL,
    "marketCap" DOUBLE PRECISION,
    "fdv" DOUBLE PRECISION,
    "volume24h" DOUBLE PRECISION,
    "volume1h" DOUBLE PRECISION,
    "source" TEXT NOT NULL,

    CONSTRAINT "TokenPricePoint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TokenLiquidityPoint" (
    "id" BIGSERIAL NOT NULL,
    "tokenId" TEXT NOT NULL,
    "ts" TIMESTAMP(3) NOT NULL,
    "liquidityUsd" DOUBLE PRECISION NOT NULL,
    "source" TEXT NOT NULL,

    CONSTRAINT "TokenLiquidityPoint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TokenHolderSnapshot" (
    "id" BIGSERIAL NOT NULL,
    "tokenId" TEXT NOT NULL,
    "ts" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "holderCount" INTEGER,
    "top10Pct" DOUBLE PRECISION,
    "topHolderPct" DOUBLE PRECISION,
    "creatorPct" DOUBLE PRECISION,
    "source" TEXT NOT NULL,
    "raw" JSONB,

    CONSTRAINT "TokenHolderSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialPost" (
    "id" TEXT NOT NULL,
    "source" "SocialSource" NOT NULL,
    "externalId" TEXT NOT NULL,
    "url" TEXT,
    "channel" TEXT,
    "author" TEXT,
    "authorId" TEXT,
    "authorFollowers" INTEGER,
    "authorCreatedAt" TIMESTAMP(3),
    "title" TEXT,
    "text" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "likes" INTEGER,
    "comments" INTEGER,
    "shares" INTEGER,
    "views" INTEGER,
    "engagementScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sentiment" DOUBLE PRECISION,
    "sentimentLabel" TEXT,
    "sentimentMethod" TEXT,
    "contentHash" TEXT NOT NULL,
    "isDuplicate" BOOLEAN NOT NULL DEFAULT false,
    "duplicateOfId" TEXT,
    "spamScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "spamReasons" TEXT[],
    "cashtags" TEXT[],
    "addresses" TEXT[],

    CONSTRAINT "SocialPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialMention" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "tokenId" TEXT,
    "symbol" TEXT NOT NULL,
    "matchType" "MentionMatch" NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "source" "SocialSource" NOT NULL,
    "authorKey" TEXT,
    "genuine" BOOLEAN NOT NULL,

    CONSTRAINT "SocialMention_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NewsArticle" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "aiSummary" TEXT,
    "aiSummaryModel" TEXT,
    "category" "NewsCategory" NOT NULL DEFAULT 'MARKET_TRENDS',
    "categoryMethod" TEXT NOT NULL DEFAULT 'rules',
    "imageUrl" TEXT,
    "author" TEXT,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "titleHash" TEXT NOT NULL,
    "duplicateOfId" TEXT,
    "duplicateCount" INTEGER NOT NULL DEFAULT 0,
    "misleadingFlags" TEXT[],
    "credibility" DOUBLE PRECISION NOT NULL DEFAULT 0.5,

    CONSTRAINT "NewsArticle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NewsTokenLink" (
    "articleId" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "matchType" TEXT NOT NULL,

    CONSTRAINT "NewsTokenLink_pkey" PRIMARY KEY ("articleId","tokenId")
);

-- CreateTable
CREATE TABLE "SecurityReport" (
    "id" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ok" BOOLEAN NOT NULL,
    "error" TEXT,
    "data" JSONB,

    CONSTRAINT "SecurityReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RiskAssessment" (
    "id" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "level" "RiskLevel" NOT NULL,
    "score" INTEGER NOT NULL,
    "coverage" DOUBLE PRECISION NOT NULL,
    "factors" JSONB NOT NULL,
    "checks" JSONB NOT NULL,
    "engineVersion" TEXT NOT NULL,

    CONSTRAINT "RiskAssessment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrendScore" (
    "id" BIGSERIAL NOT NULL,
    "tokenId" TEXT NOT NULL,
    "ts" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "score" DOUBLE PRECISION NOT NULL,
    "coverage" DOUBLE PRECISION NOT NULL,
    "components" JSONB NOT NULL,
    "flags" TEXT[],
    "mentions1h" INTEGER NOT NULL,
    "mentions24h" INTEGER NOT NULL,
    "uniqueAuthors1h" INTEGER NOT NULL,
    "uniqueSources24h" INTEGER NOT NULL,

    CONSTRAINT "TrendScore_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiAnalysis" (
    "id" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "provider" TEXT NOT NULL,
    "model" TEXT,
    "status" "AnalysisStatus" NOT NULL,
    "error" TEXT,
    "inputHash" TEXT NOT NULL,
    "input" JSONB NOT NULL,
    "sections" JSONB,
    "trigger" TEXT NOT NULL,

    CONSTRAINT "AiAnalysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserPreference" (
    "userId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserPreference_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "Watchlist" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Watchlist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WatchlistItem" (
    "id" TEXT NOT NULL,
    "watchlistId" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "priceWhenAdded" DOUBLE PRECISION,
    "buyPrice" DOUBLE PRECISION,
    "amount" DOUBLE PRECISION,
    "notes" TEXT,

    CONSTRAINT "WatchlistItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AlertRule" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "AlertType" NOT NULL,
    "name" TEXT NOT NULL,
    "tokenId" TEXT,
    "scope" TEXT NOT NULL DEFAULT 'token',
    "chainId" TEXT,
    "params" JSONB NOT NULL,
    "channels" TEXT[] DEFAULT ARRAY['web']::TEXT[],
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "cooldownMinutes" INTEGER NOT NULL DEFAULT 60,
    "lastCheckedAt" TIMESTAMP(3),
    "lastTriggeredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AlertRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "ruleId" TEXT,
    "tokenId" TEXT,
    "type" "AlertType" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "data" JSONB,
    "dedupeKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" TIMESTAMP(3),
    "deliveries" JSONB,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DataSourceStatus" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "configured" BOOLEAN NOT NULL DEFAULT true,
    "lastAttemptAt" TIMESTAMP(3),
    "lastSuccessAt" TIMESTAMP(3),
    "lastErrorAt" TIMESTAMP(3),
    "lastError" TEXT,
    "consecutiveFailures" INTEGER NOT NULL DEFAULT 0,
    "lastItemCount" INTEGER,
    "lastDurationMs" INTEGER,
    "meta" JSONB,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DataSourceStatus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobConfig" (
    "id" TEXT NOT NULL,
    "intervalSeconds" INTEGER NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JobConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobRun" (
    "id" TEXT NOT NULL,
    "job" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "status" TEXT NOT NULL,
    "stats" JSONB,
    "error" TEXT,

    CONSTRAINT "JobRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Token_discoveredAt_idx" ON "Token"("discoveredAt");

-- CreateIndex
CREATE INDEX "Token_launchedAt_idx" ON "Token"("launchedAt");

-- CreateIndex
CREATE INDEX "Token_volume24h_idx" ON "Token"("volume24h");

-- CreateIndex
CREATE INDEX "Token_liquidityUsd_idx" ON "Token"("liquidityUsd");

-- CreateIndex
CREATE INDEX "Token_marketCap_idx" ON "Token"("marketCap");

-- CreateIndex
CREATE INDEX "Token_trendScore_idx" ON "Token"("trendScore");

-- CreateIndex
CREATE INDEX "Token_priceChange24h_idx" ON "Token"("priceChange24h");

-- CreateIndex
CREATE INDEX "Token_symbol_idx" ON "Token"("symbol");

-- CreateIndex
CREATE INDEX "Token_lastMarketUpdateAt_idx" ON "Token"("lastMarketUpdateAt");

-- CreateIndex
CREATE UNIQUE INDEX "Token_chainId_address_key" ON "Token"("chainId", "address");

-- CreateIndex
CREATE INDEX "Pair_tokenId_idx" ON "Pair"("tokenId");

-- CreateIndex
CREATE UNIQUE INDEX "Pair_chainId_pairAddress_key" ON "Pair"("chainId", "pairAddress");

-- CreateIndex
CREATE INDEX "DiscoveryEvent_discoveredAt_idx" ON "DiscoveryEvent"("discoveredAt");

-- CreateIndex
CREATE UNIQUE INDEX "DiscoveryEvent_tokenId_source_key" ON "DiscoveryEvent"("tokenId", "source");

-- CreateIndex
CREATE INDEX "TokenPricePoint_tokenId_ts_idx" ON "TokenPricePoint"("tokenId", "ts");

-- CreateIndex
CREATE INDEX "TokenLiquidityPoint_tokenId_ts_idx" ON "TokenLiquidityPoint"("tokenId", "ts");

-- CreateIndex
CREATE INDEX "TokenHolderSnapshot_tokenId_ts_idx" ON "TokenHolderSnapshot"("tokenId", "ts");

-- CreateIndex
CREATE INDEX "SocialPost_publishedAt_idx" ON "SocialPost"("publishedAt");

-- CreateIndex
CREATE INDEX "SocialPost_contentHash_idx" ON "SocialPost"("contentHash");

-- CreateIndex
CREATE UNIQUE INDEX "SocialPost_source_externalId_key" ON "SocialPost"("source", "externalId");

-- CreateIndex
CREATE INDEX "SocialMention_tokenId_publishedAt_idx" ON "SocialMention"("tokenId", "publishedAt");

-- CreateIndex
CREATE INDEX "SocialMention_symbol_publishedAt_idx" ON "SocialMention"("symbol", "publishedAt");

-- CreateIndex
CREATE INDEX "SocialMention_matchType_publishedAt_idx" ON "SocialMention"("matchType", "publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SocialMention_postId_symbol_tokenId_key" ON "SocialMention"("postId", "symbol", "tokenId");

-- CreateIndex
CREATE UNIQUE INDEX "NewsArticle_url_key" ON "NewsArticle"("url");

-- CreateIndex
CREATE INDEX "NewsArticle_publishedAt_idx" ON "NewsArticle"("publishedAt");

-- CreateIndex
CREATE INDEX "NewsArticle_category_publishedAt_idx" ON "NewsArticle"("category", "publishedAt");

-- CreateIndex
CREATE INDEX "NewsArticle_titleHash_idx" ON "NewsArticle"("titleHash");

-- CreateIndex
CREATE INDEX "NewsTokenLink_tokenId_idx" ON "NewsTokenLink"("tokenId");

-- CreateIndex
CREATE INDEX "SecurityReport_tokenId_provider_fetchedAt_idx" ON "SecurityReport"("tokenId", "provider", "fetchedAt");

-- CreateIndex
CREATE INDEX "RiskAssessment_tokenId_createdAt_idx" ON "RiskAssessment"("tokenId", "createdAt");

-- CreateIndex
CREATE INDEX "TrendScore_tokenId_ts_idx" ON "TrendScore"("tokenId", "ts");

-- CreateIndex
CREATE INDEX "TrendScore_ts_idx" ON "TrendScore"("ts");

-- CreateIndex
CREATE INDEX "AiAnalysis_tokenId_createdAt_idx" ON "AiAnalysis"("tokenId", "createdAt");

-- CreateIndex
CREATE INDEX "Watchlist_userId_idx" ON "Watchlist"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "WatchlistItem_watchlistId_tokenId_key" ON "WatchlistItem"("watchlistId", "tokenId");

-- CreateIndex
CREATE INDEX "AlertRule_userId_idx" ON "AlertRule"("userId");

-- CreateIndex
CREATE INDEX "AlertRule_enabled_type_idx" ON "AlertRule"("enabled", "type");

-- CreateIndex
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_userId_dedupeKey_key" ON "Notification"("userId", "dedupeKey");

-- CreateIndex
CREATE INDEX "JobRun_job_startedAt_idx" ON "JobRun"("job", "startedAt");

-- AddForeignKey
ALTER TABLE "Token" ADD CONSTRAINT "Token_chainId_fkey" FOREIGN KEY ("chainId") REFERENCES "Chain"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pair" ADD CONSTRAINT "Pair_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscoveryEvent" ADD CONSTRAINT "DiscoveryEvent_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TokenPricePoint" ADD CONSTRAINT "TokenPricePoint_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TokenLiquidityPoint" ADD CONSTRAINT "TokenLiquidityPoint_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TokenHolderSnapshot" ADD CONSTRAINT "TokenHolderSnapshot_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialMention" ADD CONSTRAINT "SocialMention_postId_fkey" FOREIGN KEY ("postId") REFERENCES "SocialPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialMention" ADD CONSTRAINT "SocialMention_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NewsTokenLink" ADD CONSTRAINT "NewsTokenLink_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "NewsArticle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NewsTokenLink" ADD CONSTRAINT "NewsTokenLink_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SecurityReport" ADD CONSTRAINT "SecurityReport_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RiskAssessment" ADD CONSTRAINT "RiskAssessment_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrendScore" ADD CONSTRAINT "TrendScore_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiAnalysis" ADD CONSTRAINT "AiAnalysis_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Watchlist" ADD CONSTRAINT "Watchlist_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WatchlistItem" ADD CONSTRAINT "WatchlistItem_watchlistId_fkey" FOREIGN KEY ("watchlistId") REFERENCES "Watchlist"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WatchlistItem" ADD CONSTRAINT "WatchlistItem_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlertRule" ADD CONSTRAINT "AlertRule_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlertRule" ADD CONSTRAINT "AlertRule_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "AlertRule"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("id") ON DELETE SET NULL ON UPDATE CASCADE;
