import { z } from "zod";

export const AlertBody = z.object({
  type: z.enum(["NEW_TOKEN", "VOLUME_SPIKE", "LIQUIDITY_DROP", "MCAP_MILESTONE", "PRICE_CHANGE", "SOCIAL_SPIKE", "NEWS", "RISK_WARNING", "WHALE_MOVEMENT"]),
  name: z.string().trim().min(1).max(80),
  scope: z.enum(["token", "watchlist", "all"]),
  tokenId: z.string().nullable().optional(),
  chainId: z.string().nullable().optional(),
  params: z.record(z.string(), z.unknown()).default({}),
  channels: z.array(z.enum(["web", "telegram", "email"])).min(1).default(["web"]),
  cooldownMinutes: z.number().int().min(0).max(10080).default(60),
  enabled: z.boolean().default(true),
});
