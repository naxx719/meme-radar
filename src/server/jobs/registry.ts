import "server-only";
import { env } from "@/lib/env";
import * as discovery from "../services/discovery";
import * as market from "../services/market";
import * as security from "../services/security";
import * as risk from "../services/risk";
import * as trend from "../services/trend";
import * as social from "../services/social";
import * as news from "../services/news";
import * as alerts from "../services/alerts";
import { refreshJupiterFacts } from "../services/jupiter";
import { runQualityChecks } from "../services/quality";
import { runScheduledAnalyses } from "../ai/tokenAnalysis";
import { refineSentiment, summarizeNews } from "../ai/newsAndSentiment";
import { runPaperTrading } from "../paper/engine";
import { commentOnDecisions } from "../paper/commentary";

export interface JobDef {
  name: string;
  label: string;
  description: string;
  defaultInterval: number; // seconds
  run: () => Promise<unknown>;
}

/** Every automated process. Intervals are defaults; they are editable in Settings (JobConfig). */
export const JOBS: JobDef[] = [
  { name: "discovery.dexscreener", label: "Discover: DexScreener", description: "New token profiles and boosts, verified through DexScreener pairs.", defaultInterval: 60, run: discovery.discoverDexscreener },
  { name: "discovery.geckoterminal", label: "Discover: GeckoTerminal", description: "Newest pools on every enabled chain.", defaultInterval: 120, run: discovery.discoverGeckoterminal },
  { name: "discovery.jupiter", label: "Discover: Jupiter (Solana)", description: "Newly launched Solana tokens incl. pump.fun, plus 1h trending and organic rankings; each confirmed as a DexScreener pair.", defaultInterval: 90, run: discovery.discoverJupiter },
  { name: "discovery.pumpfun", label: "Discover: Pump.fun pools", description: "Most-traded pump.fun and PumpSwap pools (GeckoTerminal).", defaultInterval: 300, run: discovery.discoverPumpfun },
  { name: "discovery.birdeye", label: "Discover: Birdeye", description: "New Solana listings (needs BIRDEYE_API_KEY).", defaultInterval: 300, run: discovery.discoverBirdeye },
  { name: "discovery.social", label: "Discover: social cashtags", description: "Looks up untracked $TICKERS discussed by several distinct authors.", defaultInterval: 300, run: discovery.discoverFromSocial },
  { name: "market.update", label: "Market data refresh", description: "Price, liquidity, volume and changes for tracked tokens (DexScreener).", defaultInterval: 60, run: market.updateMarketData },
  { name: "market.shortterm", label: "15-minute change", description: "Provider-reported 15-minute change for the most active pools (GeckoTerminal).", defaultInterval: 180, run: () => market.updateShortTermFromGeckoterminal(2) },
  { name: "market.coingecko", label: "CoinGecko meme category", description: "Established memecoins and verified 7-day change.", defaultInterval: 900, run: market.updateFromCoingecko },
  { name: "market.jupiter", label: "Jupiter token facts", description: "Organic score, traders, holders, audit and an independent price for Solana tokens.", defaultInterval: 300, run: () => refreshJupiterFacts(300) },
  { name: "quality.check", label: "Data quality checks", description: "Address, pair, chain, freshness, price consistency, duplicates and suspicious volume.", defaultInterval: 300, run: () => runQualityChecks(600) },
  { name: "market.holders", label: "Holder data", description: "Holder counts and distribution (GeckoTerminal, Birdeye).", defaultInterval: 300, run: () => market.updateHolders(12) },
  { name: "security.scan", label: "Security scan", description: "GoPlus, RugCheck and Honeypot.is contract checks.", defaultInterval: 300, run: () => security.runSecurityScan(30) },
  { name: "risk.assess", label: "Risk assessment", description: "Recomputes risk labels when inputs change.", defaultInterval: 120, run: () => risk.runRiskAssessments(300) },
  { name: "trend.compute", label: "Trend detection", description: "Early-attention trend scores.", defaultInterval: 120, run: () => trend.runTrendScores(600) },
  { name: "social.reddit", label: "Social: Reddit", description: "New/hot posts and comments in configured subreddits.", defaultInterval: 300, run: social.collectReddit },
  { name: "social.x", label: "Social: X", description: "Recent search for memecoin discussion and hot tickers.", defaultInterval: 900, run: social.collectX },
  { name: "social.youtube", label: "Social: YouTube", description: "Recent memecoin videos.", defaultInterval: 1800, run: social.collectYouTube },
  { name: "social.telegram", label: "Social: Telegram", description: "Posts from public channels the bot was added to.", defaultInterval: 120, run: social.collectTelegram },
  { name: "social.discord", label: "Social: Discord", description: "Messages from permitted channels.", defaultInterval: 300, run: social.collectDiscord },
  { name: "news.rss", label: "News: RSS feeds", description: "Crypto news and ecosystem feeds.", defaultInterval: 600, run: news.collectRss },
  { name: "news.cryptopanic", label: "News: CryptoPanic", description: "Aggregated crypto news (needs CRYPTOPANIC_API_KEY).", defaultInterval: 600, run: news.collectCryptoPanic },
  { name: "ai.analyze", label: "AI token analysis", description: "Briefings for trending and new tokens.", defaultInterval: 1800, run: () => runScheduledAnalyses(env().AI_ANALYSES_PER_RUN) },
  { name: "ai.news", label: "AI news summaries", description: "Summaries of new articles from feed excerpts.", defaultInterval: 900, run: () => summarizeNews(env().AI_NEWS_PER_RUN) },
  { name: "ai.sentiment", label: "AI sentiment", description: "Refines lexicon sentiment for high-engagement posts.", defaultInterval: 900, run: () => refineSentiment(50) },
  { name: "paper.trade", label: "Paper trading agent", description: "Simulated entries and exits for each strategy (virtual money only).", defaultInterval: 300, run: runPaperTrading },
  { name: "paper.commentary", label: "Paper trading AI commentary", description: "Claude explains recent simulated decisions (needs ANTHROPIC_API_KEY).", defaultInterval: 600, run: () => commentOnDecisions(3) },
  { name: "alerts.evaluate", label: "Alerts", description: "Evaluates user alert rules and delivers notifications.", defaultInterval: 60, run: alerts.evaluateAlerts },
];

export const getJob = (name: string) => JOBS.find((j) => j.name === name);
