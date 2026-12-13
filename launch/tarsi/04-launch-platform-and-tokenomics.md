# 04: Launch platform, tokenomics, liquidity

## Platform comparison

| | **pump.fun** | **bonk.fun (LetsBonk)** | **Meteora DBC / custom (Bags, Jupiter Studio)** | **Manual SPL mint + Raydium pool** |
|---|---|---|---|---|
| Cost to create | ~free (network fees only) | ~free | Configurable | Mint ~0.02 SOL + pool creation, plus you supply all liquidity |
| Liquidity you must provide | **None.** The bonding curve creates it | None | None / configurable | **All of it** (typically 5–50+ SOL) |
| Trading fee (reported, verify) | ~1.25 % on curve, part to creator | Varies by report (~0.3–1.25 %) | ≥0.25 %, set by the launcher | Pool fee tier |
| Graduation | ~$69k MC (~85 SOL) → PumpSwap | Higher threshold (reports conflict) | Near-instant → Meteora DAMM v2 | n/a |
| Attention / flow | **Largest by far** (~$97M fees in Q4 2026) | Smaller, BONK-community flow | Smaller, depends on front-end | None by default |
| Rug-safety optics | Mint and freeze authority revoked automatically; standard, trusted contract | Similar | Depends on config | You must revoke manually; looks riskier to buyers |
| Graduation rate | ~2.2 % | Different scale | Not comparable | n/a |

**Decision: pump.fun.** It needs no upfront capital, and the fair-launch optics are standard and trusted. It also has the most organic traffic, so the creator fee can fund marketing later. The trade-off is competition: thousands of launches a day, which is why preparation (brand, community, launch timing) is everything.

**Fallback:** if pump.fun fees or rules change before launch, use bonk.fun with the same plan.

> Verify fees and graduation thresholds on the official pump.fun docs on launch day. Secondary sources conflict.

## Tokenomics

| | |
|---|---|
| Total supply | **1,000,000,000 TARSI** (pump.fun default, fixed) |
| Mint authority | Revoked (no new tokens, ever) |
| Freeze authority | Revoked |
| Presale | **None** |
| Team / marketing allocation | **None** pre-minted |
| Dev buy at creation | **Recommended: 1–2 % (≈0.3–0.6 SOL)**, disclosed publicly in the launch tweet, from one wallet, with a stated plan (e.g. "held, not sold for 30 days"). Final amount is your decision. |
| Liquidity after graduation | Created by pump.fun migration. Confirm the LP burn/lock status on the token page after graduation and publish it. |
| Creator fees | Accrue to the creator wallet. Publicly commit to a share for marketing (e.g. DexScreener Enhanced Info, artist bounties). |

### What we deliberately don't do
- **No bundled or sniped launch.** Buying a large share of supply through many wallets in the first block is visible on-chain and gets flagged by Bubblemaps, RugCheck and our own MemeRadar risk scanner. It kills trust instantly.
- **No hidden wallets, no fake volume, no wash trading.** The volume must be real.
- **No "marketing wallet" funded by selling supply.** Marketing is paid from creator fees or your own budget.

## Launch budget (estimate, all optional except gas)

| Item | Cost | Status |
|---|---|---|
| Token creation on pump.fun | ~0.02 SOL in fees | Needs your wallet signature |
| Dev buy (optional) | 0.3–0.6 SOL | Your decision |
| DexScreener Enhanced Token Info | ~$299 (listed price, verify) | After launch, needs your payment |
| Domain + hosting | ~$10–20 / yr, hosting free | Optional |
| Meme artist bounties | $50–300 | Optional, from creator fees |
| DexScreener Boosts | Variable, 12–24 h each | **Not recommended early.** Only after organic traction. |

**Minimum viable launch: ~0.05 SOL.** Recommended: ~1 SOL plus $300.

## Launch timing
- **Day:** Tue–Thu. Avoid weekends (lower flow) and the days of major macro events.
- **Time:** **14:00–16:00 UTC**, when US morning and EU afternoon overlap.
- **Avoid** launching into a market-wide red day. If SOL is down >5 % that day, push back 24 h.
- **Don't launch until** the X account has ~1 week of posts and Telegram has a core of at least 50–100 real members.
