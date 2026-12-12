"use client";
import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, Globe, MessageCircle, Send, ExternalLink, CirclePlay, AlertTriangle, ShieldAlert, ShieldCheck, ShieldQuestion, Shield, Flame } from "lucide-react";
import { getChain } from "@/lib/chains";
import { shortAddress } from "@/lib/address";
import { fmtAge, fmtPct, fmtPrice } from "@/lib/format";
import { RISK_LABELS, type RiskLevel } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { Tip } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";

export function tokenHref(t: { chainId: string; address: string }) {
  return `/token/${t.chainId}/${t.address}`;
}

export function TokenLogo({ src, symbol, size = 28, className }: { src?: string | null; symbol: string; size?: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  const hue = [...symbol].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  if (!src || failed)
    return (
      <div className={cn("flex shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold text-white/90", className)} style={{ width: size, height: size, background: `linear-gradient(135deg, hsl(${hue} 55% 35%), hsl(${(hue + 50) % 360} 55% 22%))` }}>
        {symbol.replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase() || "?"}
      </div>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" width={size} height={size} loading="lazy" onError={() => setFailed(true)} className={cn("shrink-0 rounded-full bg-muted object-cover", className)} style={{ width: size, height: size }} />;
}

export function ChainBadge({ chainId, className }: { chainId: string; className?: string }) {
  const c = getChain(chainId);
  return (
    <span className={cn("inline-flex items-center gap-1 rounded px-1 py-0.5 text-[10px] font-semibold uppercase leading-none tracking-wide", className)} style={{ color: c?.color ?? "#999", background: `${c?.color ?? "#999"}1a` }}>
      {c?.shortName ?? chainId}
    </span>
  );
}

export function Change({ v, className, digits = 1 }: { v: number | null | undefined; className?: string; digits?: number }) {
  if (v === null || v === undefined || !Number.isFinite(v)) return <span className={cn("num text-muted-foreground", className)}>—</span>;
  return <span className={cn("num", v > 0 ? "text-up" : v < 0 ? "text-down" : "text-muted-foreground", className)}>{fmtPct(v, digits)}</span>;
}

/** Price with a green/red flash when it changes. */
export function Price({ v, className }: { v: number | null | undefined; className?: string }) {
  const prev = useRef(v);
  const [flash, setFlash] = useState<"" | "up" | "down">("");
  useEffect(() => {
    if (prev.current != null && v != null && v !== prev.current) {
      setFlash(v > prev.current ? "up" : "down");
      const t = setTimeout(() => setFlash(""), 1200);
      prev.current = v;
      return () => clearTimeout(t);
    }
    prev.current = v;
  }, [v]);
  return <span className={cn("num rounded px-0.5", flash === "up" && "animate-flash-up", flash === "down" && "animate-flash-down", className)}>{fmtPrice(v)}</span>;
}

const RISK_STYLE: Record<RiskLevel, { cls: string; icon: React.ElementType }> = {
  LOW: { cls: "bg-up/10 text-up border-up/20", icon: ShieldCheck },
  MODERATE: { cls: "bg-warn/10 text-warn border-warn/25", icon: Shield },
  HIGH: { cls: "bg-down/10 text-down border-down/25", icon: ShieldAlert },
  INSUFFICIENT_DATA: { cls: "bg-muted text-muted-foreground border-border", icon: ShieldQuestion },
};

export function RiskBadge({ level, compact, className }: { level: RiskLevel | null | undefined; compact?: boolean; className?: string }) {
  if (!level)
    return (
      <Tip content="Risk not assessed yet">
        <span className={cn("inline-flex items-center gap-1 rounded border border-dashed px-1.5 py-0.5 text-[10px] text-muted-foreground", className)}>
          <ShieldQuestion className="h-3 w-3" />
          {!compact && "Pending"}
        </span>
      </Tip>
    );
  const s = RISK_STYLE[level];
  const Icon = s.icon;
  const label = RISK_LABELS[level];
  return (
    <Tip content={`${label}. Based on available data only; never a guarantee of safety.`}>
      <span className={cn("inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium leading-none", s.cls, className)}>
        <Icon className="h-3 w-3" />
        {compact ? (level === "INSUFFICIENT_DATA" ? "N/A" : level === "MODERATE" ? "MOD" : level) : label}
      </span>
    </Tip>
  );
}

export function TrendBadge({ score, className }: { score: number | null | undefined; className?: string }) {
  if (score === null || score === undefined) return <span className="text-xs text-muted-foreground">—</span>;
  const hot = score >= 50;
  const warm = score >= 25;
  return (
    <Tip content="Early-attention trend score (0–100). See Trending Early for the breakdown.">
      <span className={cn("inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold leading-none", hot ? "bg-primary/15 text-primary" : warm ? "bg-info/10 text-info" : "bg-muted text-muted-foreground", className)}>
        {hot && <Flame className="h-3 w-3" />}
        {score.toFixed(0)}
      </span>
    </Tip>
  );
}

export function CopyAddress({ address, chars = 4, className }: { address: string; chars?: number; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        navigator.clipboard?.writeText(address).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1200);
        });
      }}
      className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded font-mono text-[11px] text-muted-foreground hover:text-foreground", className)}
      title={address}
    >
      {shortAddress(address, chars)}
      {copied ? <Check className="h-3 w-3 text-up" /> : <Copy className="h-3 w-3 opacity-60" />}
    </button>
  );
}

const SOCIAL_ICON: Record<string, React.ElementType> = { twitter: XIcon, x: XIcon, telegram: Send, discord: MessageCircle, youtube: CirclePlay };

function XIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function SocialLinks({ websites, socials, className }: { websites: { url: string; label?: string }[]; socials: { type: string; url: string }[]; className?: string }) {
  const items = [...websites.slice(0, 1).map((w) => ({ type: "website", url: w.url })), ...socials.slice(0, 4)];
  if (!items.length) return <span className="text-[11px] text-muted-foreground">No links</span>;
  return (
    <div className={cn("flex items-center gap-1", className)}>
      {items.map((s, i) => {
        const Icon = s.type === "website" ? Globe : SOCIAL_ICON[s.type] ?? ExternalLink;
        return (
          <a key={i} href={s.url} target="_blank" rel="noopener noreferrer nofollow" onClick={(e) => e.stopPropagation()} className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground" title={`${s.type}: ${s.url}`}>
            <Icon className="h-3.5 w-3.5" />
          </a>
        );
      })}
    </div>
  );
}

export function Sparkline({ data, width = 80, height = 24, className }: { data?: number[]; width?: number; height?: number; className?: string }) {
  if (!data || data.length < 2) return <div style={{ width, height }} className={cn("flex items-center justify-center text-[9px] text-muted-foreground/60", className)}>no history</div>;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * width},${height - 2 - ((v - min) / range) * (height - 4)}`).join(" ");
  const up = data[data.length - 1] >= data[0];
  const color = up ? "hsl(var(--up))" : "hsl(var(--down))";
  return (
    <svg width={width} height={height} className={className} aria-hidden>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** Current time, re-rendering every `intervalMs` so relative times stay fresh. */
export function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function Age({ from, className }: { from: string | null | undefined; className?: string }) {
  const now = useNow();
  return <span className={cn("num whitespace-nowrap text-muted-foreground", className)}>{fmtAge(from, now)}</span>;
}

export function MockBadge() {
  return (
    <Tip content="Development mock data. Not real market data.">
      <Badge variant="warn" className="uppercase">Mock</Badge>
    </Tip>
  );
}

/** Launchpad (e.g. pump.fun, bonding curve progress) and data-quality warnings. */
export function QualityBadges({ t }: { t: { launchpad?: string | null; bondingCurvePct?: number | null; qualityScore?: number | null; qualityFlags?: string[] } }) {
  return (
    <>
      {t.launchpad && (
        <Tip content={t.bondingCurvePct != null ? `Launched on ${t.launchpad}; still on the bonding curve (${Math.round(t.bondingCurvePct)}% complete)` : `Launched on ${t.launchpad}`}>
          <span className="rounded border border-border px-1 text-[9.5px] text-muted-foreground">{t.launchpad}{t.bondingCurvePct != null ? ` ${Math.round(t.bondingCurvePct)}%` : ""}</span>
        </Tip>
      )}
      {t.qualityScore != null && t.qualityScore < 0.6 && (
        <Tip content={`Data quality ${Math.round(t.qualityScore * 100)}%: ${(t.qualityFlags ?? []).slice(0, 3).join("; ") || "checks failed"}. Figures may be wrong.`}>
          <span className="rounded border border-down/40 px-1 text-[9.5px] text-down">unreliable data</span>
        </Tip>
      )}
    </>
  );
}

export function StaleDot({ at, thresholdMin = 30 }: { at: string | null | undefined; thresholdMin?: number }) {
  const now = useNow();
  if (!at) return <Tip content="No market data received yet"><AlertTriangle className="h-3 w-3 text-muted-foreground" /></Tip>;
  const mins = (now - Date.parse(at)) / 60000;
  if (mins <= thresholdMin) return null;
  return (
    <Tip content={`Market data is stale: last updated ${fmtAge(at, now)} ago`}>
      <AlertTriangle className="h-3 w-3 text-warn" />
    </Tip>
  );
}

export function TokenIdentity({ t, size = 28, showAddress = true, className }: { t: { chainId: string; address: string; symbol: string; name: string; logoUrl: string | null; isMock?: boolean; lastMarketUpdateAt?: string | null; launchpad?: string | null; bondingCurvePct?: number | null; qualityScore?: number | null; qualityFlags?: string[] }; size?: number; showAddress?: boolean; className?: string }) {
  return (
    <div className={cn("flex min-w-0 items-center gap-2", className)}>
      <TokenLogo src={t.logoUrl} symbol={t.symbol} size={size} />
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="truncate font-semibold">{t.symbol}</span>
          <ChainBadge chainId={t.chainId} />
          {t.isMock && <MockBadge />}
          <QualityBadges t={t} />
          <StaleDot at={t.lastMarketUpdateAt} />
        </div>
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="min-w-0 max-w-[140px] truncate text-[11px] text-muted-foreground">{t.name}</span>
          {showAddress && <CopyAddress address={t.address} className="shrink-0" />}
        </div>
      </div>
    </div>
  );
}

/** Explicit "unavailable" marker with the reason on hover. Never a substitute number. */
export function NA({ why, className }: { why: string; className?: string }) {
  return (
    <span className={cn("num cursor-help text-muted-foreground/70", className)} title={`Unavailable: ${why}`}>
      n/a
    </span>
  );
}

interface TxnFields {
  buys5m?: number | null;
  sells5m?: number | null;
  buys1h?: number | null;
  sells1h?: number | null;
  buys24h?: number | null;
  sells24h?: number | null;
}

/** Buy vs. sell transaction counts for the shortest window that has trades. */
export function BuySellBar({ t, className }: { t: TxnFields; className?: string }) {
  const windows: [string, number | null | undefined, number | null | undefined][] = [
    ["1h", t.buys1h, t.sells1h],
    ["24h", t.buys24h, t.sells24h],
  ];
  const w = windows.find(([, b, s]) => (b ?? 0) + (s ?? 0) > 0);
  if (!w) {
    return (
      <div className={cn("text-[10.5px] text-muted-foreground", className)}>
        Buys / sells <NA why="No transaction counts reported by the DEX data provider." />
      </div>
    );
  }
  const [label, b0, s0] = w;
  const b = b0 ?? 0;
  const s = s0 ?? 0;
  const buyPct = (b / (b + s)) * 100;
  const m5 = (t.buys5m ?? 0) + (t.sells5m ?? 0) > 0 ? `${t.buys5m ?? 0}/${t.sells5m ?? 0} in 5m · ` : "";
  return (
    <div className={cn("text-[10.5px]", className)} title={`${b} buys and ${s} sells in the last ${label} (transaction counts, not wallets).`}>
      <div className="mb-1 flex justify-between">
        <span className="text-up">
          {b.toLocaleString()} buys <span className="text-muted-foreground">({buyPct.toFixed(0)}%)</span>
        </span>
        <span className="text-muted-foreground">{m5}{label}</span>
        <span className="text-down">{s.toLocaleString()} sells</span>
      </div>
      <div className="flex h-1.5 overflow-hidden rounded-full bg-down/40">
        <div className="h-full bg-up" style={{ width: `${buyPct}%` }} />
      </div>
    </div>
  );
}

interface ContractFields {
  chainId: string;
  contractVerified?: boolean | null;
  mintRevoked?: boolean | null;
  freezeRevoked?: boolean | null;
  honeypot?: boolean | null;
  lpLockedPct?: number | null;
}

/** Compact contract facts as reported by security providers; "not checked" when nothing is known. */
export function ContractBadges({ t, className }: { t: ContractFields; className?: string }) {
  const items: { label: string; good: boolean; title: string }[] = [];
  if (t.honeypot === true) items.push({ label: "Honeypot", good: false, title: "A security provider reported that this token cannot be sold." });
  if (t.chainId === "solana") {
    if (t.mintRevoked !== null && t.mintRevoked !== undefined) items.push({ label: t.mintRevoked ? "Mint off" : "Mint on", good: t.mintRevoked, title: t.mintRevoked ? "Mint authority revoked: no new supply can be created." : "Mint authority still active: new supply can be created." });
    if (t.freezeRevoked !== null && t.freezeRevoked !== undefined) items.push({ label: t.freezeRevoked ? "Freeze off" : "Freeze on", good: t.freezeRevoked, title: t.freezeRevoked ? "Freeze authority revoked." : "Freeze authority active: holder accounts can be frozen." });
  } else if (t.contractVerified !== null && t.contractVerified !== undefined) {
    items.push({ label: t.contractVerified ? "Verified" : "Unverified", good: t.contractVerified, title: t.contractVerified ? "Contract source code is verified on the block explorer (this does not mean the contract is safe)." : "Contract source code is not verified on the block explorer." });
  }
  if (t.lpLockedPct !== null && t.lpLockedPct !== undefined) items.push({ label: `LP ${t.lpLockedPct.toFixed(0)}% locked`, good: t.lpLockedPct >= 80, title: "Share of liquidity-pool tokens locked or burned, as reported by a security provider." });
  if (!items.length)
    return (
      <span className={cn("text-[10px] text-muted-foreground/70", className)} title="No security provider has reported contract checks for this token yet.">
        contract not checked
      </span>
    );
  return (
    <span className={cn("flex min-w-0 flex-wrap gap-1", className)}>
      {items.slice(0, 3).map((i) => (
        <span key={i.label} title={i.title} className={cn("rounded border px-1 py-px text-[9.5px] leading-tight", i.good ? "border-up/25 text-up" : "border-down/30 text-down")}>
          {i.label}
        </span>
      ))}
    </span>
  );
}
