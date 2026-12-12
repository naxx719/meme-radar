import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Token logos come from many CDNs (DexScreener, GeckoTerminal, CoinGecko, IPFS gateways),
  // so we render them with plain <img> tags instead of next/image remote patterns.
  serverExternalPackages: ["pg", "ioredis"],
  poweredByHeader: false,
};

export default nextConfig;
