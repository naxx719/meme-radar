/** Display formatting helpers (client + server). Missing values render as "—", never 0. */
export const DASH = "—";

export function fmtUsd(v: number | null | undefined, opts: { compact?: boolean } = {}): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return DASH;
  const compact = opts.compact ?? true;
  const abs = Math.abs(v);
  if (compact && abs >= 1000) {
    const units: [number, string][] = [[1e12, "T"], [1e9, "B"], [1e6, "M"], [1e3, "K"]];
    for (const [d, s] of units) if (abs >= d) return `$${(v / d).toFixed(abs / d >= 100 ? 0 : abs / d >= 10 ? 1 : 2)}${s}`;
  }
  return `$${v.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

/** Prices of memecoins range from 1e-12 to 1e5; use subscript-zero notation for tiny values. */
export function fmtPrice(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return DASH;
  if (v === 0) return "$0";
  const abs = Math.abs(v);
  if (abs >= 1) return `$${v.toLocaleString("en-US", { maximumFractionDigits: abs >= 1000 ? 0 : 4 })}`;
  if (abs >= 0.0001) return `$${v.toFixed(6).replace(/0+$/, "").replace(/\.$/, "")}`;
  const str = abs.toFixed(20);
  const match = str.match(/^0\.(0+)(\d{1,4})/);
  if (!match) return `$${v.toExponential(3)}`;
  const zeros = match[1].length;
  const sub = String(zeros).split("").map((d) => "₀₁₂₃₄₅₆₇₈₉"[Number(d)]).join("");
  return `$0.0${sub}${match[2].replace(/0+$/, "") || "0"}`;
}

export function fmtPct(v: number | null | undefined, digits = 1): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return DASH;
  const sign = v > 0 ? "+" : "";
  if (Math.abs(v) >= 10000) return `${sign}${(v / 1000).toFixed(0)}K%`;
  return `${sign}${v.toFixed(Math.abs(v) >= 100 ? 0 : digits)}%`;
}

export function fmtNum(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return DASH;
  if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
  if (Math.abs(v) >= 1e4) return `${(v / 1e3).toFixed(1)}K`;
  return v.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

export function fmtAge(from: string | Date | null | undefined, now: number = Date.now()): string {
  if (!from) return DASH;
  const t = typeof from === "string" ? Date.parse(from) : from.getTime();
  if (!Number.isFinite(t)) return DASH;
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h}h${m % 60 && h < 10 ? ` ${m % 60}m` : ""}`;
  const d = Math.floor(h / 24);
  if (d < 60) return `${d}d`;
  const mo = Math.floor(d / 30);
  if (mo < 24) return `${mo}mo`;
  return `${Math.floor(d / 365)}y`;
}

export function fmtTimeAgo(from: string | Date | null | undefined): string {
  const a = fmtAge(from);
  return a === DASH ? "never" : `${a} ago`;
}

export function fmtDateTime(v: string | Date | null | undefined): string {
  if (!v) return DASH;
  const d = typeof v === "string" ? new Date(v) : v;
  return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
