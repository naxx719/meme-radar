// Builds the posting calendar (7 days pre-launch + 30 days post-launch) as CSV and Markdown.
//   node launch/tarsi/tools/build-calendar.mjs [LAUNCH_DATE=YYYY-MM-DD]
// Times are UTC. Nothing here posts anything: it is a schedule for approved accounts.
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const LAUNCH = process.argv[2] ?? "2027-01-13"; // proposed: Wednesday
const L = new Date(`${LAUNCH}T00:00:00Z`);
const day = (offset) => new Date(L.getTime() + offset * 864e5);
const iso = (d) => d.toISOString().slice(0, 10);
const dow = (d) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getUTCDay()];

// Verified-style tarsier facts (general zoology; keep the crypto twist as the joke, not the fact)
const FACTS = [
  ["each of a tarsier's eyes is about as big as its whole brain.", "explains a lot about the holders."],
  ["tarsiers can't move their eyes in their sockets. to look away they have to turn their whole head.", "he will not be turning his head away from the chart."],
  ["tarsiers can rotate their heads almost 180° in each direction.", "two charts. one tarsier. zero blinking."],
  ["tarsiers are the only entirely carnivorous primates. mostly insects.", "he eats bugs. and FUD."],
  ["the name comes from their extremely long tarsus (ankle) bones.", "long ankles, long time horizon (not advice)."],
  ["tarsiers can leap many times their own body length between trees.", "the leap from 'just looking' to 'aped in' is also impressive."],
  ["philippine tarsiers can call in ultrasound, a pitch humans can't hear.", "like your portfolio screaming at 3am."],
  ["tarsiers are nocturnal. they do their best work at night.", "relatable."],
  ["a tarsier fits in the palm of a human hand.", "small cap energy."],
  ["tarsiers are very sensitive to stress and are protected in sanctuaries in the philippines.", "be gentle with him. and with yourself. log off sometimes."],
  ["tarsier fingertips end in round sticky pads for gripping branches.", "that's what grip strength looks like."],
  ["the tarsier lineage goes back tens of millions of years.", "he's seen cycles."],
];
const MEMES = [
  ["me at 3am \"just checking\"", "meme-3am.png"],
  ["eyes: 2\nbrain cells: also 2", "pfp.png"],
  ["analysts say the chart is \"doing something\". tarsi agrees. tarsi does not know what.", "sticker-07-side-eye.png"],
  ["normal animals blink 15 times a minute. tarsi: 0.", "sticker-01-staring.png"],
  ["when someone in the chat says \"dev when moon\"", "sticker-03-unimpressed.png"],
  ["me opening the app after promising i'd stop checking", "sticker-02-shocked.png"],
  ["the tarsier your therapist told you not to worry about", "sticker-01-staring.png"],
  ["gn (lying)", "sticker-06-sleepy.png"],
];

const rows = [];
const add = (offset, time, platform, type, text, asset = "", note = "") =>
  rows.push({ date: iso(day(offset)), day: dow(day(offset)), rel: offset < 0 ? `D${offset}` : offset === 0 ? "LAUNCH" : `D+${offset}`, time, platform, type, text, asset, note });

// ----- Pre-launch (D-7 .. D-1): fixed narrative -----
const pre = {
  "-7": ["he doesn't blink. 👁️👁️", "logo-mark.png"],
  "-6": ["fun fact: each of a tarsier's eyes is bigger than its brain. anyway, how's your portfolio", "pfp.png"],
  "-5": ["me at 3am \"just checking\"", "meme-3am.png"],
  "-4": ["introducing tarsi. the tarsier who never blinks.\n$TARSI: fair launch on solana soon. no presale. no team allocation. that's the whole pitch.", "x-banner.png"],
  "-3": ["made him some stickers. reply with your favourite 👇", "sticker-sheet.png"],
  "-2": ["meme contest: best tarsi meme before launch gets pinned + a shoutout. tag #TARSI. templates in the portal.", "sticker-08-wagmi.png"],
  "-1": [`tomorrow. 15:00 UTC.\nthe CA will ONLY be posted here and in the portal. anyone DMing you a CA is a scammer.`, "post-announcement.png"],
};
for (let o = -7; o <= -1; o++) {
  add(o, "15:00", "X", "story", pre[o][0], pre[o][1]);
  add(o, "15:05", "Telegram", "crosspost", pre[o][0], pre[o][1]);
  add(o, "16:00-17:00", "X", "engagement", "20–30 genuine replies (with sticker reactions) on relevant Solana/meme conversations. No ticker spam.", "", "manual");
}
add(-4, "16:00", "Reddit", "intro", "r/SolanaMemeCoins: concept intro post (template in 09). Only if the account meets the sub's rules.", "x-banner.png", "check sub rules first");

// ----- Launch day -----
add(0, "14:50", "All", "checklist", "Run 08-launch-day-runbook.md T−10 checks.");
add(0, "15:00", "pump.fun", "launch", "YOU create the token and sign in your wallet.", "token-icon.png", "🔐 owner only");
add(0, "15:01", "X+Telegram", "launch", "Launch tweet template from 05 with CA. Pin on both.", "post-announcement.png");
add(0, "15:10", "X", "meme", "WHAT", "sticker-02-shocked.png");
add(0, "15:20", "X+Telegram", "transparency", "RugCheck / MemeRadar scan screenshot: authorities revoked, holder distribution.");
add(0, "16:00", "Telegram", "event", "Voice chat: staring contest (first to blink loses).");
add(0, "17:00-21:00", "X", "meme", "A meme or community repost every 20–30 min. Never post price.");
add(0, "22:00", "Reddit", "launch", "r/CryptoMoonShots launch post using the sub's required template (see 09).", "post-announcement.png", "check template/flair");

// ----- Post-launch (D+1 .. D+30): weekly rhythm -----
for (let o = 1; o <= 30; o++) {
  const d = day(o);
  const w = d.getUTCDay();
  const fact = FACTS[(o - 1) % FACTS.length];
  const meme = MEMES[(o - 1) % MEMES.length];
  add(o, "13:00", "X+Telegram", "ritual", "gm (didn't sleep) 👁️👁️", "sticker-04-love.png");
  if (w === 1) add(o, "16:00", "X", "tarsi-fact", `tarsi fact: ${fact[0]}\n${fact[1]}`, "logo-mark.png");
  if (w === 2) add(o, "16:00", "X+Telegram", "contest", "weekly meme contest is open. best one by sunday gets pinned + bounty (announced amount, paid on-chain with tx link).", "sticker-08-wagmi.png");
  if (w === 3) add(o, "16:00", "X", "meme", meme[0], meme[1]);
  if (w === 4) add(o, "16:00", "X+Telegram", "transparency", "weekly numbers: holders, top-10 %, liquidity, creator fees spent (tx links). From tools/track.mjs.", "", "data from tracker");
  if (w === 5) add(o, "16:00", "X", "tarsi-fact", `tarsi fact: ${fact[0]}\n${fact[1]}`, "logo-mark.png");
  if (w === 6) add(o, "18:00", "Telegram", "event", "Saturday staring contest (voice chat, 20 min).");
  if (w === 0) add(o, "18:00", "X+Telegram", "recap", "week recap: contest winner, best community memes (credited), what's next.");
  add(o, "21:00", "X", "meme", w === 3 ? MEMES[(o + 3) % MEMES.length][0] : meme[0], w === 3 ? MEMES[(o + 3) % MEMES.length][1] : meme[1]);
  if (o % 7 === 3) add(o, "17:00", "Reddit", "community", "Share the best community meme (credited) in a meme-friendly sub, with no CA in the title. Engage in comments.", "", "max 1 Reddit post/week");
  add(o, "every 6h", "Ops", "tracking", "node tools/track.mjs <CA>; note any risk flags.", "", "automatable");
}
// milestone-conditional (not dated)
const conditional = [
  ["on graduation", "X+Telegram", "he made it to the big branch. (no price talk)", "sticker-08-wagmi.png"],
  ["on graduation", "DexScreener", "🔐 Approve Enhanced Token Info order (assets ready).", "dex-header.png"],
  ["1,000 holders", "X", "1,000 tarsiers. 2,000 eyes. 0 blinks.", "pfp.png"],
  ["if T+72h < 100 holders", "Ops", "Stop paid spend (07 stop-loss). Keep posting casually.", ""],
];

mkdirSync(join(root, "content"), { recursive: true });
const esc = (s) => `"${String(s).replace(/"/g, '""')}"`;
const cols = ["date", "day", "rel", "time", "platform", "type", "text", "asset", "note"];
writeFileSync(join(root, "content", "calendar.csv"), [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n") + "\n");

let md = `# 10: 37-day posting calendar\n\nProposed launch: **${LAUNCH} (${dow(L)}) 15:00 UTC**. Regenerate for another date: \`node tools/build-calendar.mjs YYYY-MM-DD\`. Spreadsheet version: [content/calendar.csv](content/calendar.csv). All times UTC. Assets are in \`assets/png/\`.\n\nDaily rhythm after launch: **13:00 gm ritual · 16:00 themed post · 21:00 meme**. Weekly: Mon fact · Tue contest · Wed meme · Thu transparency · Fri fact · Sat voice chat · Sun recap. Reddit at most once a week.\n`;
let cur = "";
for (const r of rows) {
  if (r.date !== cur) { cur = r.date; md += `\n### ${r.rel} · ${r.day} ${r.date}\n\n| Time | Platform | Type | Post | Asset |\n|---|---|---|---|---|\n`; }
  md += `| ${r.time} | ${r.platform} | ${r.type} | ${r.text.replace(/\n/g, "<br>").replace(/\|/g, "\\|")}${r.note ? ` _(${r.note})_` : ""} | ${r.asset} |\n`;
}
md += `\n### Milestone-triggered (undated)\n\n| Trigger | Platform | Post | Asset |\n|---|---|---|---|\n${conditional.map((c) => `| ${c.join(" | ")} |`).join("\n")}\n`;
writeFileSync(join(root, "10-posting-calendar.md"), md);
console.log(`${rows.length} scheduled items, ${LAUNCH} launch`);
