-- CreateEnum
CREATE TYPE "PaperPositionStatus" AS ENUM ('OPEN', 'CLOSED');

-- AlterTable
ALTER TABLE "Token" ADD COLUMN     "buys5m" INTEGER,
ADD COLUMN     "contractVerified" BOOLEAN,
ADD COLUMN     "freezeRevoked" BOOLEAN,
ADD COLUMN     "honeypot" BOOLEAN,
ADD COLUMN     "lpLockedPct" DOUBLE PRECISION,
ADD COLUMN     "mintRevoked" BOOLEAN,
ADD COLUMN     "priceChange15m" DOUBLE PRECISION,
ADD COLUMN     "priceChange5m" DOUBLE PRECISION,
ADD COLUMN     "riskFlags" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "sells5m" INTEGER,
ADD COLUMN     "top10HolderPct" DOUBLE PRECISION,
ADD COLUMN     "volume5m" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "PaperStrategy" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "params" JSONB NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "startingBalance" DOUBLE PRECISION NOT NULL,
    "cash" DOUBLE PRECISION NOT NULL,
    "realizedPnl" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "feesPaid" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "lastRunAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaperStrategy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaperPosition" (
    "id" TEXT NOT NULL,
    "strategyId" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "status" "PaperPositionStatus" NOT NULL DEFAULT 'OPEN',
    "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "entryPrice" DOUBLE PRECISION NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL,
    "costUsd" DOUBLE PRECISION NOT NULL,
    "entryLiquidity" DOUBLE PRECISION,
    "peakPrice" DOUBLE PRECISION NOT NULL,
    "lastPrice" DOUBLE PRECISION NOT NULL,
    "lastPriceAt" TIMESTAMP(3) NOT NULL,
    "closedAt" TIMESTAMP(3),
    "exitPrice" DOUBLE PRECISION,
    "proceedsUsd" DOUBLE PRECISION,
    "pnlUsd" DOUBLE PRECISION,
    "pnlPct" DOUBLE PRECISION,
    "exitReason" TEXT,

    CONSTRAINT "PaperPosition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaperTrade" (
    "id" TEXT NOT NULL,
    "strategyId" TEXT NOT NULL,
    "positionId" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "side" TEXT NOT NULL,
    "ts" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "marketPrice" DOUBLE PRECISION NOT NULL,
    "fillPrice" DOUBLE PRECISION NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL,
    "valueUsd" DOUBLE PRECISION NOT NULL,
    "feeUsd" DOUBLE PRECISION NOT NULL,
    "slippagePct" DOUBLE PRECISION NOT NULL,
    "pnlUsd" DOUBLE PRECISION,
    "reason" TEXT NOT NULL,

    CONSTRAINT "PaperTrade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaperDecision" (
    "id" TEXT NOT NULL,
    "strategyId" TEXT NOT NULL,
    "tokenId" TEXT,
    "ts" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "action" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "checks" JSONB NOT NULL,
    "snapshot" JSONB NOT NULL,
    "aiCommentary" TEXT,
    "aiModel" TEXT,

    CONSTRAINT "PaperDecision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaperEquityPoint" (
    "id" BIGSERIAL NOT NULL,
    "strategyId" TEXT NOT NULL,
    "ts" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "equity" DOUBLE PRECISION NOT NULL,
    "cash" DOUBLE PRECISION NOT NULL,
    "positionsValue" DOUBLE PRECISION NOT NULL,
    "openPositions" INTEGER NOT NULL,

    CONSTRAINT "PaperEquityPoint_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PaperPosition_strategyId_status_idx" ON "PaperPosition"("strategyId", "status");

-- CreateIndex
CREATE INDEX "PaperPosition_tokenId_idx" ON "PaperPosition"("tokenId");

-- CreateIndex
CREATE INDEX "PaperTrade_strategyId_ts_idx" ON "PaperTrade"("strategyId", "ts");

-- CreateIndex
CREATE INDEX "PaperTrade_tokenId_idx" ON "PaperTrade"("tokenId");

-- CreateIndex
CREATE INDEX "PaperDecision_strategyId_ts_idx" ON "PaperDecision"("strategyId", "ts");

-- CreateIndex
CREATE INDEX "PaperDecision_ts_idx" ON "PaperDecision"("ts");

-- CreateIndex
CREATE INDEX "PaperEquityPoint_strategyId_ts_idx" ON "PaperEquityPoint"("strategyId", "ts");

-- AddForeignKey
ALTER TABLE "PaperPosition" ADD CONSTRAINT "PaperPosition_strategyId_fkey" FOREIGN KEY ("strategyId") REFERENCES "PaperStrategy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperPosition" ADD CONSTRAINT "PaperPosition_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperTrade" ADD CONSTRAINT "PaperTrade_strategyId_fkey" FOREIGN KEY ("strategyId") REFERENCES "PaperStrategy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperTrade" ADD CONSTRAINT "PaperTrade_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperDecision" ADD CONSTRAINT "PaperDecision_strategyId_fkey" FOREIGN KEY ("strategyId") REFERENCES "PaperStrategy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperDecision" ADD CONSTRAINT "PaperDecision_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperEquityPoint" ADD CONSTRAINT "PaperEquityPoint_strategyId_fkey" FOREIGN KEY ("strategyId") REFERENCES "PaperStrategy"("id") ON DELETE CASCADE ON UPDATE CASCADE;
