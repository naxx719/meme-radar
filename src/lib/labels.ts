/** Client-safe labels shared across UI. */
export type RiskLevel = "LOW" | "MODERATE" | "HIGH" | "INSUFFICIENT_DATA";
export const RISK_LABELS: Record<RiskLevel, string> = {
  LOW: "Low detected risk",
  MODERATE: "Moderate detected risk",
  HIGH: "High detected risk",
  INSUFFICIENT_DATA: "Insufficient data",
};
export const NEWS_CATEGORY_LABELS: Record<string, string> = {
  NEW_LAUNCH: "New launches",
  EXCHANGE_LISTING: "Exchange listings",
  TOKEN_MIGRATION: "Token migrations",
  PARTNERSHIP: "Partnerships",
  COMMUNITY: "Community",
  SECURITY_INCIDENT: "Security incidents",
  REGULATORY: "Regulatory",
  MARKET_TRENDS: "Market trends",
};
export const SOCIAL_SOURCE_LABELS: Record<string, string> = {
  X: "X", REDDIT: "Reddit", YOUTUBE: "YouTube", TELEGRAM: "Telegram", DISCORD: "Discord", NEWS: "News",
};
export const ALERT_TYPE_LABELS: Record<string, string> = {
  NEW_TOKEN: "New coin launch",
  VOLUME_SPIKE: "Sudden volume increase",
  LIQUIDITY_DROP: "Liquidity change",
  MCAP_MILESTONE: "Market-cap milestone",
  PRICE_CHANGE: "Price change",
  SOCIAL_SPIKE: "Unusual social activity",
  NEWS: "Significant news",
  RISK_WARNING: "Security / risk warning",
  WHALE_MOVEMENT: "Large holder movement",
};
