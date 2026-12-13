# 03: Social setup (X + Telegram)

> **Blocked on you.** Creating accounts needs your login, phone or email verification, and a captcha. I can't (and shouldn't) do that for you. Everything below is copy-paste ready, so setup takes about 15 minutes.
> Use a **fresh email** dedicated to the project, and turn on 2FA (authenticator app, not SMS) on both accounts.

## X (Twitter)

**Handle options**, in order of preference. I couldn't check availability from here, so try them in order:
1. `@TarsiOnSol`
2. `@tarsi_sol`
3. `@TarsiStares`
4. `@neverblinktarsi`

**Display name:** `Tarsi 👁️👁️ $TARSI`
**Bio (≤160):**
```
the tarsier who never blinks. eyes bigger than his brain. fair launch on solana. no presale, no team bags, no promises. only stare.
```
**Location:** `the chart, 3am`  **Website:** the landing page once hosted (see `website/`)
**Avatar:** `assets/png/pfp.png`  **Header:** `assets/png/x-banner.png`

**Pinned tweet (pre-launch):**
```
he doesn't blink.
he doesn't sleep.
he doesn't understand the chart.

he's just like you.

$TARSI, coming to solana. fair launch. no presale. no team allocation.
the only official CA will be posted here. ignore every other one. 👁️👁️
```
(attach `pfp.png` or `meme-3am.png`)

**Settings:** turn on "Protect against impersonation" if offered, and turn DMs **off** (scammers DM pretending to be the team).

## Telegram

**Group name:** `Tarsi Portal 👁️👁️ $TARSI`  **Public link options:** `t.me/tarsiportal`, `t.me/tarsi_sol`
**Photo:** `assets/png/telegram-avatar.png`
**Description:**
```
Official $TARSI community. The tarsier who never blinks.
⚠️ Admins will NEVER DM you first. Never share your seed phrase. The only CA is pinned.
```

**Pinned message:**
```
👁️👁️ welcome to the portal.

$TARSI: the tarsier who never blinks. eyes bigger than his brain.

📌 CA: [posted at launch, only here and on X @TarsiOnSol]
🐦 X: [link]
📊 Chart: [DexScreener link at launch]

rules:
1. admins never DM first. anyone who does is a scammer.
2. no other CAs, no shilling other coins, no "dev when moon".
3. memes > complaints.
4. nothing here is financial advice. only buy what you can lose. memecoins mostly go to zero.
```

**Setup checklist (do as owner):**
- [ ] Group type: public supergroup. Enable "Topics" only if it grows past ~2k members.
- [ ] Add an anti-spam / captcha bot. Rose or Shieldy-style bots are common; pick one you trust and give it minimum permissions.
- [ ] Turn on slow mode at 10 s during launch hour.
- [ ] Restrict new members from sending links and media for the first 10 minutes.
- [ ] Make a **separate announcement channel** (`t.me/tarsi_announcements`), read-only, linked to the group.
- [ ] Upload the sticker pack: message @Stickers, `/newpack`, then upload `sticker-01…08.png` (512×512 PNGs are already the right size), pick emojis 👁 😳 😐 😍 🔥 😴 👀 💪.
- [ ] Recruit 2–3 trusted moderators **before** launch, in different time zones.

## Optional, later
- A **website** (`website/index.html` is ready) on Vercel or Netlify, with a domain like `tarsi.lol` or `tarsicoin.xyz` (needs your payment).
- A TikTok or Instagram account reposting the best community memes.
