/**
 * Meme-narrative detection by transparent keyword groups. A narrative's activity is counted
 * from real collected text only: names/symbols of tokens launched in the window, genuine
 * social posts and news headlines. Growth compares the last 24h with the 24h before.
 */
export interface NarrativeDef {
  key: string;
  label: string;
  terms: string[]; // matched as whole words, case-insensitive
}

export const NARRATIVES: NarrativeDef[] = [
  { key: "ai", label: "AI & agents", terms: ["ai", "agent", "agents", "gpt", "neural", "bot", "llm", "agi", "sentient"] },
  { key: "dogs", label: "Dog coins", terms: ["dog", "doge", "shib", "inu", "puppy", "pup", "wif", "bonk", "shiba"] },
  { key: "cats", label: "Cat coins", terms: ["cat", "kitty", "meow", "popcat", "mew", "kitten"] },
  { key: "frogs", label: "Frogs & Pepe", terms: ["pepe", "frog", "kek", "ribbit", "toad"] },
  { key: "politics", label: "Political", terms: ["trump", "maga", "biden", "election", "president", "kamala", "vote", "melania"] },
  { key: "celebrity", label: "Celebrity & influencer", terms: ["elon", "musk", "kanye", "drake", "celebrity", "influencer", "mrbeast"] },
  { key: "gaming", label: "Gaming", terms: ["game", "gaming", "play", "arcade", "pixel", "quest", "nft"] },
  { key: "animals", label: "Other animals", terms: ["monkey", "ape", "penguin", "hamster", "bear", "bull", "duck", "goat", "fish", "panda"] },
  { key: "food", label: "Food", terms: ["pizza", "burger", "taco", "banana", "cookie", "milk", "coffee"] },
  { key: "space", label: "Space & moon", terms: ["moon", "mars", "rocket", "space", "alien", "galaxy", "nasa"] },
  { key: "anime", label: "Anime & Japan", terms: ["anime", "chan", "kun", "waifu", "neko", "senpai", "japan"] },
  { key: "launchpads", label: "Launchpads (pump.fun etc.)", terms: ["pump.fun", "pumpfun", "letsbonk", "bonkfun", "moonshot", "four.meme", "clanker"] },
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const REGEX = new Map(NARRATIVES.map((n) => [n.key, new RegExp(`(^|[^a-z0-9])(${[...n.terms].sort((a, b) => b.length - a.length).map(escape).join("|")})(?=$|[^a-z0-9])`, "i")]));

/** Narrative keys matched by a text (each narrative counted once per text). */
export function matchNarratives(text: string): string[] {
  if (!text) return [];
  // Split camelCase / PascalCase token names ("CatWifHat" → "Cat Wif Hat")
  const t = text.replace(/([a-z])([A-Z])/g, "$1 $2");
  return NARRATIVES.filter((n) => REGEX.get(n.key)!.test(t)).map((n) => n.key);
}

export interface NarrativeCounts {
  tokens: number;
  posts: number;
  news: number;
}

export interface NarrativeRow {
  key: string;
  label: string;
  current: NarrativeCounts;
  previous: NarrativeCounts;
  total: number;
  previousTotal: number;
  growthPct: number | null; // null when there was no activity in the previous window
  examples: { tokenIds: string[]; postIds: string[]; newsIds: string[] };
}

export interface NarrativeInput {
  id: string;
  text: string;
  at: Date;
  kind: keyof NarrativeCounts;
}

/** Aggregate items into per-narrative counts for [now-24h, now] vs [now-48h, now-24h]. */
export function aggregateNarratives(items: NarrativeInput[], now = new Date()): NarrativeRow[] {
  const split = now.getTime() - 86400000;
  const rows = new Map<string, NarrativeRow>();
  for (const n of NARRATIVES) {
    rows.set(n.key, { key: n.key, label: n.label, current: { tokens: 0, posts: 0, news: 0 }, previous: { tokens: 0, posts: 0, news: 0 }, total: 0, previousTotal: 0, growthPct: null, examples: { tokenIds: [], postIds: [], newsIds: [] } });
  }
  for (const it of items) {
    const isCurrent = it.at.getTime() >= split;
    for (const key of matchNarratives(it.text)) {
      const r = rows.get(key)!;
      (isCurrent ? r.current : r.previous)[it.kind]++;
      if (isCurrent) {
        const ex = it.kind === "tokens" ? r.examples.tokenIds : it.kind === "posts" ? r.examples.postIds : r.examples.newsIds;
        if (ex.length < 6) ex.push(it.id);
      }
    }
  }
  const sum = (c: NarrativeCounts) => c.tokens + c.posts + c.news;
  return [...rows.values()]
    .map((r) => {
      const total = sum(r.current);
      const previousTotal = sum(r.previous);
      return { ...r, total, previousTotal, growthPct: previousTotal > 0 ? ((total - previousTotal) / previousTotal) * 100 : null };
    })
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total);
}

/** Words that mark a headline or post as being about a scam, exploit or other negative event. */
export const NEGATIVE_TERMS = ["rug", "rugpull", "rug pull", "rugged", "scam", "scammer", "exploit", "exploited", "hack", "hacked", "drain", "drained", "drainer", "phishing", "honeypot", "fraud", "ponzi", "lawsuit", "sec charges", "charged", "arrested", "stolen", "theft", "attack", "vulnerability", "compromised", "delisted", "delist", "warning", "fake"];
// Longest terms first so "rug pull" wins over "rug".
const NEG_RE = new RegExp(`(^|[^a-z])(${[...NEGATIVE_TERMS].sort((a, b) => b.length - a.length).map(escape).join("|")})(?=$|[^a-z])`, "i");

export function negativeTerms(text: string): string[] {
  if (!text) return [];
  const out = new Set<string>();
  const re = new RegExp(NEG_RE.source, "gi");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) out.add(m[2].toLowerCase());
  return [...out];
}
