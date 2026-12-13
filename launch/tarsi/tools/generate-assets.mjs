// Generates every $TARSI brand asset as SVG, then renders PNGs with Playwright.
// Usage (from repo root): node launch/tarsi/tools/generate-assets.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(root, "assets");
mkdirSync(join(OUT, "svg"), { recursive: true });
mkdirSync(join(OUT, "png"), { recursive: true });

// ---------- Brand palette ----------
export const C = {
  midnight: "#140F2A",
  dusk: "#2A1F55",
  amber: "#FFB224",
  amberDeep: "#E07A00",
  fur: "#C99A6B",
  furLight: "#E8C49A",
  furDark: "#8A5F3C",
  pink: "#E9A08F",
  moss: "#3DDC97",
  red: "#FF5A6E",
  cream: "#FFF4E0",
  ink: "#120B06",
};
const FONT = "'Inter Display','Inter',Arial,sans-serif";

// ---------- The mascot ----------
// Drawn in a 512x512 box. Options change the expression.
function tarsi({
  pupil = 40, // pupil radius (0..70). Small = shocked, big = cute/loving
  look = [0, 0], // pupil offset
  lid = 0, // 0..1 how far the upper lids are closed (1 = sleepy / unimpressed)
  mouth = "smile", // smile | o | flat | grin
  hands = true,
  heartEyes = false,
  laserEyes = false,
} = {}) {
  const eye = (cx) => {
    const cy = 250;
    const r = 80;
    const px = cx + look[0];
    const py = cy + look[1];
    const lidH = lid * r * 1.15;
    const id = `clip${cx}`;
    const pupilEl = heartEyes
      ? `<path transform="translate(${px} ${py}) scale(${pupil / 40})" d="M0 22 C-40 -4 -26 -36 0 -16 C26 -36 40 -4 0 22Z" fill="${C.red}"/>`
      : `<circle cx="${px}" cy="${py}" r="${pupil}" fill="${C.ink}"/>`;
    const laser = laserEyes
      ? `<polygon points="${px},${py - 10} ${px + (cx < 256 ? -700 : 700)},${py - 260} ${px + (cx < 256 ? -700 : 700)},${py - 140} ${px},${py + 10}" fill="${C.red}" opacity="0.85"/>`
      : "";
    return `
    <circle cx="${cx}" cy="${cy}" r="${r + 14}" fill="${C.furDark}"/>
    <clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>
    <g clip-path="url(#${id})">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#iris)"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.amberDeep}" stroke-width="10" opacity=".55"/>
      ${pupilEl}
      ${heartEyes ? "" : `<circle cx="${px - pupil * 0.35 - 6}" cy="${py - pupil * 0.45 - 8}" r="${Math.max(9, pupil * 0.32)}" fill="#fff"/>
      <circle cx="${px + pupil * 0.45 + 4}" cy="${py + pupil * 0.35 + 4}" r="${Math.max(4, pupil * 0.12)}" fill="#fff" opacity=".85"/>`}
      ${lid > 0 ? `<rect x="${cx - r - 2}" y="${cy - r - 2}" width="${2 * r + 4}" height="${lidH + 2}" fill="${C.fur}"/>
      <line x1="${cx - r}" y1="${cy - r + lidH}" x2="${cx + r}" y2="${cy - r + lidH}" stroke="${C.furDark}" stroke-width="8" stroke-linecap="round"/>` : ""}
    </g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.ink}" stroke-width="6"/>
    ${laser}`;
  };

  const mouths = {
    smile: `<path d="M236 360 Q256 378 276 360" fill="none" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/>`,
    grin: `<path d="M228 352 Q256 360 284 352 Q280 392 256 392 Q232 392 228 352Z" fill="${C.ink}"/><path d="M242 380 Q256 372 270 380 Q264 390 256 390 Q248 390 242 380Z" fill="${C.pink}"/>`,
    o: `<ellipse cx="256" cy="368" rx="13" ry="17" fill="${C.ink}"/>`,
    flat: `<line x1="238" y1="366" x2="274" y2="366" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/>`,
  };

  // paws resting on the branch, disc-tipped fingers curling down over it
  const hand = (x, flip) => {
    const s = flip ? -1 : 1;
    const fingers = [-27, -9, 9, 27]
      .map(
        (dx) => `
      <path d="M${x + dx * s} 452 L${x + dx * s} 482" stroke="${C.fur}" stroke-width="12" stroke-linecap="round"/>
      <circle cx="${x + dx * s}" cy="486" r="9" fill="${C.furLight}" stroke="${C.furDark}" stroke-width="3"/>`
      )
      .join("");
    return `${fingers}<ellipse cx="${x}" cy="448" rx="44" ry="20" fill="${C.fur}" stroke="${C.furDark}" stroke-width="3"/>`;
  };

  return `
  <defs>
    <radialGradient id="iris" cx="50%" cy="45%" r="60%">
      <stop offset="0" stop-color="#FFE08A"/>
      <stop offset=".55" stop-color="${C.amber}"/>
      <stop offset="1" stop-color="${C.amberDeep}"/>
    </radialGradient>
    <radialGradient id="furG" cx="50%" cy="40%" r="65%">
      <stop offset="0" stop-color="${C.furLight}"/>
      <stop offset="1" stop-color="${C.fur}"/>
    </radialGradient>
  </defs>
  <!-- ears -->
  <ellipse cx="96" cy="120" rx="66" ry="84" transform="rotate(-28 96 120)" fill="${C.fur}"/>
  <ellipse cx="100" cy="126" rx="38" ry="54" transform="rotate(-28 100 126)" fill="${C.pink}"/>
  <ellipse cx="416" cy="120" rx="66" ry="84" transform="rotate(28 416 120)" fill="${C.fur}"/>
  <ellipse cx="412" cy="126" rx="38" ry="54" transform="rotate(28 412 126)" fill="${C.pink}"/>
  <!-- head -->
  <ellipse cx="256" cy="280" rx="200" ry="168" fill="url(#furG)"/>
  <path d="M226 128 Q256 104 286 128 Q256 120 226 128Z" fill="${C.furDark}" opacity=".5"/>
  ${eye(172)}
  ${eye(340)}
  <!-- nose -->
  <path d="M244 330 Q256 322 268 330 Q262 342 256 342 Q250 342 244 330Z" fill="${C.ink}"/>
  ${mouths[mouth]}
  ${hands ? `<rect x="30" y="456" width="452" height="22" rx="11" fill="${C.furDark}"/>${hand(150, false)}${hand(362, true)}` : ""}`;
}

const svg = (w, h, body, bg = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${bg}${body}</svg>`;

const stars = (w, h, n, seed = 7) => {
  let s = seed;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return Array.from({ length: n }, () => `<circle cx="${(rnd() * w).toFixed(1)}" cy="${(rnd() * h).toFixed(1)}" r="${(rnd() * 2 + 0.6).toFixed(1)}" fill="${C.cream}" opacity="${(rnd() * 0.6 + 0.2).toFixed(2)}"/>`).join("");
};

const nightBg = (w, h) => `
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.midnight}"/><stop offset="1" stop-color="${C.dusk}"/></linearGradient></defs>
  <rect width="${w}" height="${h}" fill="url(#sky)"/>${stars(w, h, Math.round((w * h) / 6000))}`;

// decorative candle chart (no real data; purely visual)
const candles = (x0, y0, w, h, n = 22) => {
  const step = w / n;
  let p = h * 0.85;
  let out = "";
  let s = 3;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < n; i++) {
    const up = rnd() > 0.35;
    const d = (rnd() * h) / 7;
    const o = p;
    const c = up ? p - d : p + d * 0.6;
    p = Math.max(h * 0.08, Math.min(h * 0.92, c));
    const top = Math.min(o, p) - rnd() * 14;
    const bot = Math.max(o, p) + rnd() * 14;
    const col = up ? C.moss : C.red;
    const x = x0 + i * step;
    out += `<line x1="${x + step * 0.35}" y1="${y0 + top}" x2="${x + step * 0.35}" y2="${y0 + bot}" stroke="${col}" stroke-width="3"/>`;
    out += `<rect x="${x}" y="${y0 + Math.min(o, p)}" width="${step * 0.7}" height="${Math.max(4, Math.abs(o - p))}" fill="${col}" rx="2"/>`;
  }
  return out;
};

const assets = {};

// 1. Logo mark (transparent) + profile picture (circle-safe, dark bg)
assets["logo-mark"] = svg(512, 512, tarsi());
assets["pfp"] = svg(
  1024,
  1024,
  `<g transform="translate(112 150) scale(1.5625)">${tarsi()}</g>`,
  `${nightBg(1024, 1024)}<circle cx="512" cy="560" r="420" fill="${C.dusk}" opacity=".55"/>`
);
assets["token-icon"] = svg(
  1024,
  1024,
  `<g transform="translate(64 120) scale(1.75)">${tarsi({ hands: false })}</g>`,
  `<rect width="1024" height="1024" fill="${C.amber}"/><circle cx="512" cy="512" r="470" fill="${C.midnight}"/>`
);

// 2. Wordmark + horizontal lockup
const wordmark = (x, y, size, color = C.cream) =>
  `<text x="${x}" y="${y}" font-family="${FONT}" font-weight="900" font-size="${size}" fill="${color}" letter-spacing="-2"><tspan fill="${C.amber}">$</tspan>TARSI</text>`;
assets["lockup-horizontal"] = svg(1600, 512, `<g transform="translate(20 0)">${tarsi()}</g>${wordmark(560, 330, 230)}`);
assets["lockup-horizontal-dark"] = svg(1600, 512, `<g transform="translate(20 0)">${tarsi()}</g>${wordmark(560, 330, 230)}`, nightBg(1600, 512));

// 3. X / Twitter header 1500x500 (keep left-bottom clear for the avatar overlap)
assets["x-banner"] = svg(
  1500,
  500,
  `<g opacity=".28">${candles(520, 150, 620, 300)}</g>
   <g transform="translate(1080 40) scale(0.88)">${tarsi({ look: [-14, 6] })}</g>
   ${wordmark(470, 210, 150)}
   <text x="476" y="282" font-family="${FONT}" font-weight="700" font-size="46" fill="${C.cream}">Eyes bigger than his brain.</text>
   <text x="476" y="340" font-family="${FONT}" font-weight="700" font-size="46" fill="${C.amber}">Never blinks.</text>`,
  nightBg(1500, 500)
);

// 4. DexScreener / launchpad header (3:1, 1500x500) — centred, no avatar overlap
assets["dex-header"] = svg(
  1500,
  500,
  `<g opacity=".22">${candles(560, 360, 880, 120, 30)}</g>
   <g transform="translate(60 20) scale(0.9)">${tarsi()}</g>
   ${wordmark(560, 250, 170)}
   <text x="566" y="330" font-family="${FONT}" font-weight="700" font-size="44" fill="${C.cream}">The tarsier that never blinks. On Solana.</text>`,
  nightBg(1500, 500)
);

// 5. Telegram group photo + Telegram sticker pack (512x512, transparent)
assets["telegram-avatar"] = assets["pfp"];
const stickers = {
  "sticker-01-staring": { opts: {}, caption: "" },
  "sticker-02-shocked": { opts: { pupil: 14, mouth: "o" }, caption: "WHAT" },
  "sticker-03-unimpressed": { opts: { lid: 0.45, mouth: "flat", look: [18, 10] }, caption: "sir." },
  "sticker-04-love": { opts: { heartEyes: true, pupil: 44, mouth: "grin" }, caption: "gm" },
  "sticker-05-lasers": { opts: { laserEyes: true, pupil: 22, mouth: "grin" }, caption: "" },
  "sticker-06-sleepy": { opts: { lid: 0.85, mouth: "flat" }, caption: "gn (lying)" },
  "sticker-07-side-eye": { opts: { pupil: 26, look: [48, 4], lid: 0.3, mouth: "flat" }, caption: "" },
  "sticker-08-wagmi": { opts: { pupil: 54, mouth: "grin" }, caption: "still watching" },
};
for (const [name, { opts, caption }] of Object.entries(stickers)) {
  const sc = caption ? 0.8 : 0.9;
  const cap = caption
    ? `<text x="256" y="490" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="54" fill="${C.cream}" stroke="${C.ink}" stroke-width="10" paint-order="stroke">${caption}</text>`
    : "";
  assets[name] = svg(512, 512, `<g transform="translate(${(512 - 512 * sc) / 2} 4) scale(${sc})">${tarsi(opts)}</g>${cap}`);
}

// 6. Launch-day / announcement post template (1200x675)
assets["post-announcement"] = svg(
  1200,
  675,
  `<g transform="translate(700 150) scale(0.95)">${tarsi({ pupil: 54, mouth: "grin" })}</g>
   ${wordmark(70, 210, 150)}
   <text x="76" y="300" font-family="${FONT}" font-weight="800" font-size="56" fill="${C.cream}">is live on Solana.</text>
   <text x="76" y="380" font-family="${FONT}" font-weight="600" font-size="34" fill="${C.furLight}">CA: [paste contract address]</text>
   <text x="76" y="600" font-family="${FONT}" font-weight="600" font-size="28" fill="${C.cream}" opacity=".7">Memecoin. No utility, no promises. Only stare.</text>`,
  nightBg(1200, 675)
);

// 7. Meme template: "the chart at 3am"
assets["meme-3am"] = svg(
  1200,
  1200,
  `<rect x="60" y="60" width="1080" height="560" rx="24" fill="#0B0820" stroke="${C.dusk}" stroke-width="6"/>
   <g>${candles(110, 120, 980, 460, 30)}</g>
   <g transform="translate(345 560) scale(1)">${tarsi({ pupil: 18, look: [0, -24] })}</g>
   <text x="600" y="1160" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="64" fill="${C.cream}" stroke="${C.ink}" stroke-width="10" paint-order="stroke">me at 3am "just checking"</text>`,
  nightBg(1200, 1200)
);

// 7b. More memes
const caption = (x, y, size, text) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="${size}" fill="${C.cream}" stroke="${C.ink}" stroke-width="10" paint-order="stroke">${text}</text>`;
assets["meme-eyes-vs-brain"] = svg(
  1200,
  1200,
  `${caption(600, 130, 76, "size comparison")}
   <g transform="translate(345 220)">${tarsi({ pupil: 30 })}</g>
   <circle cx="517" cy="470" r="104" fill="none" stroke="${C.moss}" stroke-width="8" stroke-dasharray="18 12"/>
   <line x1="300" y1="400" x2="430" y2="430" stroke="${C.moss}" stroke-width="6" stroke-linecap="round"/>
   <ellipse cx="600" cy="920" rx="104" ry="86" fill="${C.pink}" stroke="${C.ink}" stroke-width="7"/>
   <path d="M530 900 q25 -35 50 0 q25 35 50 0 q20 -25 30 -5 M540 950 q30 -20 60 0 q30 20 60 0" fill="none" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/>
   ${caption(190, 390, 48, "one (1) eye")}
   ${caption(600, 800, 48, "his entire brain")}
   ${caption(600, 1140, 56, "he's just like us")}`,
  nightBg(1200, 1200)
);
assets["meme-dev-when-moon"] = svg(
  1200,
  1200,
  `${caption(600, 150, 64, "someone in the chat:")}
   ${caption(600, 240, 80, "\"dev when moon\"")}
   <g transform="translate(225 330) scale(1.47)">${tarsi({ lid: 0.45, mouth: "flat", look: [18, 10] })}</g>
   ${caption(600, 1150, 96, "sir.")}`,
  nightBg(1200, 1200)
);
// Tarsi Facts card series (Mon/Fri posts)
const FACT_CARDS = [
  ["Each of his eyes is about", "as big as his whole brain."],
  ["He can't move his eyes.", "He turns his whole head instead."],
  ["He can turn his head", "almost 180° each way."],
  ["He's nocturnal.", "Does his best work at 3am."],
];
FACT_CARDS.forEach(([a, b], i) => {
  assets[`fact-card-0${i + 1}`] = svg(
    1200,
    675,
    `<rect x="40" y="40" width="1120" height="595" rx="32" fill="#ffffff0d" stroke="${C.amber}" stroke-width="4"/>
     <text x="90" y="150" font-family="${FONT}" font-weight="900" font-size="44" fill="${C.amber}">TARSI FACT #${i + 1}</text>
     <text x="90" y="300" font-family="${FONT}" font-weight="800" font-size="60" fill="${C.cream}">${a}</text>
     <text x="90" y="380" font-family="${FONT}" font-weight="800" font-size="60" fill="${C.cream}">${b}</text>
     <text x="90" y="590" font-family="${FONT}" font-weight="700" font-size="34" fill="${C.furLight}">$TARSI · the tarsier who never blinks</text>
     <g transform="translate(900 395) scale(0.48)">${tarsi({ hands: false, pupil: 34 })}</g>`,
    nightBg(1200, 675)
  );
});

// 8. Brand colour swatch sheet
const sw = Object.entries(C);
assets["palette"] = svg(
  1400,
  320,
  sw
    .map(
      ([k, v], i) => `<rect x="${20 + i * 114}" y="20" width="100" height="200" rx="14" fill="${v}" stroke="#0003"/>
  <text x="${70 + i * 114}" y="252" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="17" fill="#222">${k}</text>
  <text x="${70 + i * 114}" y="278" text-anchor="middle" font-family="'JetBrains Mono',monospace" font-size="15" fill="#555">${v}</text>`
    )
    .join(""),
  `<rect width="1400" height="320" fill="#fff"/>`
);

// ---------- write SVGs ----------
for (const [name, s] of Object.entries(assets)) writeFileSync(join(OUT, "svg", `${name}.svg`), s);

// ---------- render PNGs ----------
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
const sizes = { pfp: 400, "telegram-avatar": 640, "token-icon": 512 }; // platform-preferred sizes
for (const [name, s] of Object.entries(assets)) {
  const w = +s.match(/width="(\d+)"/)[1];
  const h = +s.match(/height="(\d+)"/)[1];
  const targetW = sizes[name] ?? w;
  const scale = targetW / w;
  await page.setViewportSize({ width: Math.round(w * scale), height: Math.round(h * scale) });
  await page.setContent(
    `<html><body style="margin:0;background:transparent">${s.replace("<svg ", `<svg style="display:block;width:${w * scale}px;height:${h * scale}px" `)}</body></html>`
  );
  await page.screenshot({ path: join(OUT, "png", `${name}.png`), omitBackground: true });
}
await browser.close();
console.log(`wrote ${Object.keys(assets).length} assets to ${OUT}`);
