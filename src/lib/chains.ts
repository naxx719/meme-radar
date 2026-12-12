/** Static chain registry. Safe to import from client and server. */
export interface ChainDef {
  id: string;
  name: string;
  shortName: string;
  isEvm: boolean;
  evmChainId?: number;
  dexscreenerId: string;
  geckoterminalId: string;
  coingeckoId?: string;
  explorerUrl: string; // token page prefix
  nativeSymbol: string;
  color: string; // badge colour
  goplusSupported: boolean;
  honeypotIsSupported: boolean;
}

export const CHAINS: ChainDef[] = [
  { id: "solana", name: "Solana", shortName: "SOL", isEvm: false, dexscreenerId: "solana", geckoterminalId: "solana", coingeckoId: "solana", explorerUrl: "https://solscan.io/token/", nativeSymbol: "SOL", color: "#9945FF", goplusSupported: true, honeypotIsSupported: false },
  { id: "ethereum", name: "Ethereum", shortName: "ETH", isEvm: true, evmChainId: 1, dexscreenerId: "ethereum", geckoterminalId: "eth", coingeckoId: "ethereum", explorerUrl: "https://etherscan.io/token/", nativeSymbol: "ETH", color: "#627EEA", goplusSupported: true, honeypotIsSupported: true },
  { id: "base", name: "Base", shortName: "BASE", isEvm: true, evmChainId: 8453, dexscreenerId: "base", geckoterminalId: "base", coingeckoId: "base", explorerUrl: "https://basescan.org/token/", nativeSymbol: "ETH", color: "#0052FF", goplusSupported: true, honeypotIsSupported: true },
  { id: "bsc", name: "BNB Chain", shortName: "BSC", isEvm: true, evmChainId: 56, dexscreenerId: "bsc", geckoterminalId: "bsc", coingeckoId: "binance-smart-chain", explorerUrl: "https://bscscan.com/token/", nativeSymbol: "BNB", color: "#F0B90B", goplusSupported: true, honeypotIsSupported: true },
  { id: "arbitrum", name: "Arbitrum", shortName: "ARB", isEvm: true, evmChainId: 42161, dexscreenerId: "arbitrum", geckoterminalId: "arbitrum", coingeckoId: "arbitrum-one", explorerUrl: "https://arbiscan.io/token/", nativeSymbol: "ETH", color: "#28A0F0", goplusSupported: true, honeypotIsSupported: false },
  { id: "polygon", name: "Polygon", shortName: "POL", isEvm: true, evmChainId: 137, dexscreenerId: "polygon", geckoterminalId: "polygon_pos", coingeckoId: "polygon-pos", explorerUrl: "https://polygonscan.com/token/", nativeSymbol: "POL", color: "#8247E5", goplusSupported: true, honeypotIsSupported: false },
  { id: "avalanche", name: "Avalanche", shortName: "AVAX", isEvm: true, evmChainId: 43114, dexscreenerId: "avalanche", geckoterminalId: "avax", coingeckoId: "avalanche", explorerUrl: "https://snowtrace.io/token/", nativeSymbol: "AVAX", color: "#E84142", goplusSupported: true, honeypotIsSupported: false },
];

const byId = new Map(CHAINS.map((c) => [c.id, c]));
const byDexscreener = new Map(CHAINS.map((c) => [c.dexscreenerId, c]));
const byGecko = new Map(CHAINS.map((c) => [c.geckoterminalId, c]));
const byCoingecko = new Map(CHAINS.filter((c) => c.coingeckoId).map((c) => [c.coingeckoId!, c]));

export const getChain = (id: string) => byId.get(id);
export const chainFromDexscreener = (id: string) => byDexscreener.get(id);
export const chainFromGeckoterminal = (id: string) => byGecko.get(id);
export const chainFromCoingecko = (id: string) => byCoingecko.get(id);
