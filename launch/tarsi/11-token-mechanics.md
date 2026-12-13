# 11: Token mechanics: bonding curve, liquidity, creator fees, the launch transaction

## How a pump.fun launch works, step by step
1. **Create.** You submit name, ticker, image and links. pump.fun creates a standard SPL token with a **fixed 1,000,000,000 supply and 6 decimals**, and with **no mint or freeze authority** (nobody can print more tokens or freeze wallets). Metadata is uploaded for you.
2. **Bonding curve.** Instead of a liquidity pool, all tokens sit in a program-controlled **bonding curve**. Price is a formula of how many tokens are already sold: each buy moves the price up the curve and each sell moves it down. There is no LP for anyone to pull, which is why a curve can't be "rugged" the classic way. (Holders can still dump, and the creator can still sell their own buy.)
3. **Graduation.** When the curve sells out (third-party sources say ~85 SOL raised, ≈ $69k market cap, depending on SOL price), the token **migrates to PumpSwap**. The collected SOL plus the reserved tokens become a real AMM pool, and the LP tokens are **burned** (reported by lifecycle guides; confirm on the pool page after graduation). The migration fee is **0.015 SOL**, taken from the curve.
4. **After graduation.** It trades like any Solana token: DexScreener, Jupiter routing, Birdeye.

## Fees (from pump.fun's official fee page; re-check on launch day)

| Stage | Total fee | Creator | Protocol | LP |
|---|---|---|---|---|
| Bonding curve | 1.25 % | **0.30 %** | 0.95 % | 0 % |
| Graduation | 0.015 SOL flat | n/a | n/a | n/a |
| PumpSwap canonical pool | tiered by market cap | tiered (sources disagree: from 0.05 % up to ~0.95 % by tier) | rest | rest |
| PumpSwap non-canonical pool | 0.30 % | 0 % | n/a | most |

**What that means for you:** the creator wallet earns **0.30 % of every trade on the curve**. Example: $100k of curve volume → about $300 in creator fees. After graduation the share depends on the tier. Creator fees are claimed from pump.fun by the creator wallet (a transaction you sign).

**Our public commitment (recommended):** spend creator fees on (1) DexScreener Enhanced Info, (2) community meme bounties, and (3) optionally a community-voted tarsier conservation donation. Report every spend with a tx link in the weekly transparency post.

## Supply and distribution

| Bucket | Share | Notes |
|---|---|---|
| Bonding curve (public, fair launch) | ~98–99 % at launch | Everyone buys on the same curve, the creator included |
| Creator dev buy | 1–2 % (your decision) | Bought in the creation transaction at the lowest curve price. **Disclose it.** |
| Presale / team / marketing / airdrop | 0 % | None. Keeps the holder chart clean for RugCheck and Bubblemaps |

**Watch after launch** (the tracker reports these): top-10 holder % (healthy below ~25–30 % excluding the curve and pool), clusters of fresh wallets buying in the first block (snipers or bundles), and liquidity vs volume (a volume-to-liquidity ratio above ~20× often means bot or wash activity).

## The launch transaction: prepared, not signed

Everything the transaction contains is prepared in [`token/token-config.json`](token/token-config.json) and [`token/metadata.json`](token/metadata.json).

**How it gets built and approved:** on launch day you open pump.fun's create page and fill the form from the config (copy-paste table in 08). pump.fun assembles the create (+ optional dev buy) transaction and your wallet (Phantom or Solflare) shows it for approval. **Nothing happens until you click Approve.** I don't build a raw transaction against pump.fun's program myself: an unofficial hand-built create instruction risks a malformed or lost launch, and the official form is the path whose output your wallet can simulate.

**Check in the wallet pop-up before approving:**
- [ ] The site is the real `pump.fun` (typed by you, not from an ad or DM)
- [ ] The SOL leaving = dev buy amount + ~0.02 SOL fees, **nothing more**
- [ ] There is no "approve unlimited" / "delegate" / "set authority" instruction and no transfer to an unknown address
- [ ] The wallet's simulation shows you **receiving** TARSI tokens equal to your dev-buy %

**Cost to you:** ~0.02 SOL network and creation fees + dev buy (0.3–0.6 SOL for ~1–2 %, curve-dependent).

## Sources
- [pump.fun fees (official)](https://pump.fun/docs/fees)
- [soltokencreator: graduation explained](https://www.soltokencreator.io/blog/pump-fun-graduation-explained)
- [smithii: creator fees 2026](https://smithii.io/en/pump-fun-creator-fees/)
- [coinpaprika: creator revenue share](https://coinpaprika.com/education/actually-earn-launching-token/)
- [alchemii: pump.fun guide 2026](https://www.alchemii.io/blog/pump-fun)
