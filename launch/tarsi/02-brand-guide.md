# 02: Brand guide

![lockup](assets/png/lockup-horizontal-dark.png)

## Character
**Tarsi** is a small, round tarsier with two enormous amber eyes. He grips a branch with disc-tipped fingers (a real tarsier trait, and our secondary visual cue). He never blinks. He is sincere and confused, never smug. The joke is always *with* the holder, never at them.

**Voice:** short, lowercase-friendly, deadpan. Lines like "still watching.", "sir.", "gm (didn't sleep)".
**Never say:** price predictions, "100x", "guaranteed", "next BONK", "safe", "financial freedom", anything about returns.

## Palette
![palette](assets/png/palette.png)

| Token | Hex | Use |
|---|---|---|
| midnight | `#140F2A` | Primary background |
| dusk | `#2A1F55` | Gradient end, cards |
| amber | `#FFB224` | Eyes, `$`, highlights, CTAs |
| amberDeep | `#E07A00` | Iris edge, hover |
| fur / furLight / furDark | `#C99A6B` / `#E8C49A` / `#8A5F3C` | Mascot |
| pink | `#E9A08F` | Inner ears |
| moss / red | `#3DDC97` / `#FF5A6E` | Chart candles only |
| cream | `#FFF4E0` | Text on dark |
| ink | `#120B06` | Pupils, outlines |

## Type
- **Headlines / wordmark:** Inter Display Black (900), tight tracking (-2). The `$` is always amber.
- **Body:** Inter 600–700.
- **Numbers / CA:** JetBrains Mono.

## Logo rules
- The mark is the face. Always keep **both eyes fully visible**: the eyes *are* the logo.
- Minimum size: 32 px (it holds up; check `token-icon.png`).
- Don't recolour the eyes, add blinks to the primary mark, or put the mascot on bright backgrounds without the midnight disc.

## Asset index (`assets/png`, editable sources in `assets/svg`, regenerate with `node tools/generate-assets.mjs`)

| File | Size | Where it goes |
|---|---|---|
| `token-icon.png` | 512×512 | pump.fun image, DexScreener icon, Jupiter / wallets |
| `pfp.png` | 400×400 | X profile picture |
| `telegram-avatar.png` | 640×640 | Telegram group photo |
| `x-banner.png` | 1500×500 | X header (left side kept clear for the avatar) |
| `dex-header.png` | 1500×500 (3:1) | DexScreener Enhanced Token Info header, pump.fun banner |
| `logo-mark.png` | 512×512 transparent | General use |
| `lockup-horizontal(-dark).png` | 1600×512 | Website, press, stream overlays |
| `sticker-01…08.png` | 512×512 transparent | Telegram sticker pack (@Stickers bot), reaction images |
| `post-announcement.png` | 1200×675 | Launch tweet (paste the CA in the SVG first) |
| `meme-3am.png` | 1200×1200 | First meme / pinned community template |
| `meme-eyes-vs-brain.png`, `meme-dev-when-moon.png` | 1200×1200 | Memes for the calendar |
| `fact-card-01…04.png` | 1200×675 | Tarsi Facts series (Mon/Fri) |
| `palette.png` | n/a | Reference |

![stickers](assets/png/sticker-sheet.png)

Sticker set: staring · WHAT (shocked) · sir. (unimpressed) · gm (heart eyes) · lasers · gn (lying) · side-eye · still watching.
