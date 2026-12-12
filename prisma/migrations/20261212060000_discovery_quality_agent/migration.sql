-- AlterTable
ALTER TABLE "JobRun" ADD COLUMN     "attempts" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "trigger" TEXT;

-- AlterTable
ALTER TABLE "PaperStrategy" ADD COLUMN     "haltReason" TEXT,
ADD COLUMN     "haltedUntil" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "PaperTrade" ADD COLUMN     "orderKey" TEXT;

-- AlterTable
ALTER TABLE "Token" ADD COLUMN     "bondingCurvePct" DOUBLE PRECISION,
ADD COLUMN     "jupiterCheckedAt" TIMESTAMP(3),
ADD COLUMN     "jupiterVerified" BOOLEAN,
ADD COLUMN     "launchpad" TEXT,
ADD COLUMN     "marketScore" DOUBLE PRECISION,
ADD COLUMN     "organicBuyers1h" INTEGER,
ADD COLUMN     "organicScore" DOUBLE PRECISION,
ADD COLUMN     "organicScoreLabel" TEXT,
ADD COLUMN     "pairConfirmedAt" TIMESTAMP(3),
ADD COLUMN     "qualityCheckedAt" TIMESTAMP(3),
ADD COLUMN     "qualityDetail" JSONB,
ADD COLUMN     "qualityFlags" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "qualityScore" DOUBLE PRECISION,
ADD COLUMN     "socialScore" DOUBLE PRECISION,
ADD COLUMN     "traders1h" INTEGER,
ADD COLUMN     "trendConfidence" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "TrendScore" ADD COLUMN     "confidence" DOUBLE PRECISION,
ADD COLUMN     "marketScore" DOUBLE PRECISION,
ADD COLUMN     "socialScore" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "PaperAgentRun" (
    "id" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "status" TEXT NOT NULL,
    "scanned" INTEGER NOT NULL DEFAULT 0,
    "eligible" INTEGER NOT NULL DEFAULT 0,
    "entries" INTEGER NOT NULL DEFAULT 0,
    "exits" INTEGER NOT NULL DEFAULT 0,
    "skipped" INTEGER NOT NULL DEFAULT 0,
    "summary" JSONB,
    "error" TEXT,

    CONSTRAINT "PaperAgentRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OpsEvent" (
    "id" TEXT NOT NULL,
    "ts" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kind" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "deliveries" JSONB,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "OpsEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PaperAgentRun_startedAt_idx" ON "PaperAgentRun"("startedAt");

-- CreateIndex
CREATE INDEX "OpsEvent_ts_idx" ON "OpsEvent"("ts");

-- CreateIndex
CREATE INDEX "OpsEvent_subject_ts_idx" ON "OpsEvent"("subject", "ts");

-- CreateIndex
CREATE UNIQUE INDEX "PaperTrade_orderKey_key" ON "PaperTrade"("orderKey");

-- CreateIndex
CREATE INDEX "Token_qualityScore_idx" ON "Token"("qualityScore");


-- Duplicate-order protection: at most one OPEN simulated position per strategy and token.
CREATE UNIQUE INDEX "PaperPosition_one_open_per_token" ON "PaperPosition"("strategyId", "tokenId") WHERE status = 'OPEN';
