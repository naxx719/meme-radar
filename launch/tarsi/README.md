# $TARSI launch kit: the tarsier who never blinks 👁️👁️

![banner](assets/png/x-banner.png)

Everything needed to launch **Tarsi ($TARSI)** on Solana. Read in order:

1. [Research and concept](01-research-and-concept.md): market scan, the opportunity, name and ticker, description
2. [Brand guide](02-brand-guide.md): character, palette, type, asset index
3. [Social setup](03-social-setup.md): X and Telegram copy, handles, pinned posts, moderation
4. [Platform and tokenomics](04-launch-platform-and-tokenomics.md): pump.fun vs alternatives, supply, dev buy, budget, timing
5. [Marketing campaign](05-marketing-campaign.md): 7-day pre-launch, launch day, 30 days, content bank
6. [DexScreener and community](06-dexscreener-and-community.md)
7. [Roadmap and milestones](07-roadmap.md)
8. [Launch-day runbook](08-launch-day-runbook.md)
9. [Communities and Reddit](09-communities-and-reddit.md): where to post, sub rules, Reddit templates
10. [Posting calendar](10-posting-calendar.md): 154 dated posts, D−7 to D+30 ([CSV](content/calendar.csv))
11. [Token mechanics](11-token-mechanics.md): bonding curve, liquidity, creator fees, the launch transaction, plus [token config](token/token-config.json)
12. [Landing page](website/index.html): static and self-contained, deployable as-is ([preview](assets/png/website-preview.png))

Tools: `node tools/generate-assets.mjs` (artwork) · `node tools/build-calendar.mjs [YYYY-MM-DD]` (calendar) · `node tools/track.mjs <CA> [--every 300]` (launch metrics → `tracking/`). Work history: [LOG.md](LOG.md).

## Status tracker

### ✅ Done
- [x] Market research (live MemeRadar data and web), narrative analysis, ticker collision check
- [x] Concept, name, ticker, mascot, pitch, project description
- [x] Logo mark, token icon, X avatar and banner, Telegram avatar, DexScreener header, horizontal lockups
- [x] 8-sticker Telegram pack, launch announcement graphic, first meme, palette sheet (SVG sources plus PNGs)
- [x] Brand guide
- [x] X and Telegram profile copy, pinned posts, rules, moderation setup
- [x] Launch platform comparison and decision (pump.fun), tokenomics, budget, timing
- [x] Full marketing campaign plus content bank
- [x] DexScreener visibility plan and community playbook
- [x] Milestone roadmap with honest odds and a project stop-loss
- [x] Launch-day runbook and pump.fun form copy
- [x] Landing page draft
- [x] Reddit and community research with post templates
- [x] 30-day (+7 pre-launch) daily posting calendar, CSV and Markdown
- [x] Token mechanics explainer (bonding curve, creator fees, liquidity) and the prepared launch config
- [x] Launch tracker (market cap, liquidity, holders, trading, risk) on MemeRadar, tested live
- [x] 6 more content graphics (2 memes, 4 Tarsi Fact cards)

### 🔐 Waiting on you (login, payment, signature or decision)
- [ ] Create the X account (handle options in 03) and upload the avatar and banner
- [ ] Create the Telegram group and announcement channel; add a captcha bot; upload stickers
- [ ] Create the Reddit account and start the 2–4 week warm-up (normal participation, no promo)
- [ ] Optional: enable Computer use or Claude in Chrome so I can drive the browser for posting and profile setup after you log in
- [ ] Confirm or change the proposed launch date (Wed 2027-01-13 15:00 UTC)
- [ ] Give me the launch wallet's **public** address (optional, for tracking the dev wallet)
- [ ] Decide: dev-buy size (recommended 1–2 %, disclosed) and launch date
- [ ] Optional: buy a domain and approve hosting the landing page
- [ ] Launch day: create the token on pump.fun with your wallet (only you sign)
- [ ] After launch: approve the DexScreener Enhanced Token Info payment (~$299)

### ⏭️ Next for me once accounts exist
- [ ] Post or schedule the calendar on your accounts (needs a browser connection or your login)
- [ ] Produce 10–15 more memes and Tarsi Facts graphics
- [ ] Fill the CA into the launch graphic and website on launch day
- [ ] Monitor the token with MemeRadar and write the first transparency report

> Memecoins are extremely high-risk, and nothing in this kit is financial advice or a promise of value. No fake volume, wash trading, bundling or undisclosed paid promotion, ever.
