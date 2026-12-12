"use client";
import Link from "next/link";
import { ExternalLink, Copy as CopyIcon, ShieldOff } from "lucide-react";
import { fmtNum, fmtTimeAgo } from "@/lib/format";
import { SOCIAL_SOURCE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { tokenHref, TokenLogo } from "@/components/token/bits";
import { Badge } from "@/components/ui/badge";
import { Tip } from "@/components/ui/tooltip";

export interface Post {
  id: string;
  source: string;
  url: string | null;
  channel: string | null;
  author: string | null;
  title?: string | null;
  text: string;
  publishedAt: string;
  engagement?: { likes: number | null; comments: number | null; shares: number | null; views: number | null; score: number | null } | number | null;
  sentimentLabel: string | null;
  sentimentMethod?: string | null;
  isDuplicate?: boolean;
  spamScore?: number;
  spamReasons?: string[];
  genuine?: boolean;
  tokens?: { id: string; symbol: string; chainId: string; address: string; logoUrl: string | null; matchType: string; confidence: number }[];
  unresolved?: string[];
  matchType?: string;
}

const SENT = { positive: "up", negative: "down", neutral: "default" } as const;

export function PostItem({ p }: { p: Post }) {
  const filtered = p.isDuplicate || (p.spamScore ?? 0) >= 0.6 || p.genuine === false;
  const eng = typeof p.engagement === "object" && p.engagement ? p.engagement : null;
  return (
    <li className={cn("px-3 py-2.5", filtered && "opacity-55")}>
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
        <Badge className="text-[10px]">{SOCIAL_SOURCE_LABELS[p.source] ?? p.source}</Badge>
        {p.channel && <span className="truncate">{p.channel}</span>}
        {p.author && <span className="truncate">· {p.author}</span>}
        <time dateTime={p.publishedAt} title={new Date(p.publishedAt).toLocaleString()}>· {fmtTimeAgo(p.publishedAt)}</time>
        <span className="rounded border border-warn/30 px-1 text-[9.5px] text-warn" title="Social posts are unverified claims made by third parties.">unverified</span>
        {p.sentimentLabel && (
          <Tip content={`Sentiment estimated by ${p.sentimentMethod === "llm" ? "the AI model" : "a keyword lexicon"}; treat as approximate.`}>
            <Badge variant={SENT[p.sentimentLabel as keyof typeof SENT] ?? "default"} className="text-[10px]">
              {p.sentimentLabel}
            </Badge>
          </Tip>
        )}
        {p.isDuplicate && (
          <Badge variant="warn" className="text-[10px]">
            <CopyIcon className="h-3 w-3" /> duplicate
          </Badge>
        )}
        {(p.spamScore ?? 0) >= 0.6 && (
          <Tip content={(p.spamReasons ?? []).join(", ") || "Spam heuristics"}>
            <Badge variant="warn" className="text-[10px]">
              <ShieldOff className="h-3 w-3" /> likely spam
            </Badge>
          </Tip>
        )}
        {p.url && (
          <a href={p.url} target="_blank" rel="noopener noreferrer nofollow" className="ml-auto inline-flex items-center gap-1 hover:text-foreground">
            source <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
      {p.title && <div className="mt-1 text-[13px] font-medium">{p.title}</div>}
      <p className="mt-1 line-clamp-3 whitespace-pre-line break-words text-[12.5px] text-foreground/85">{p.text}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        {p.tokens?.map((t) => (
          <Tip key={t.id} content={`Matched by ${t.matchType === "ADDRESS" ? "contract address" : "cashtag"} (confidence ${Math.round(t.confidence * 100)}%)`}>
            <Link href={tokenHref(t)} className="inline-flex items-center gap-1 rounded border bg-panel-2 px-1.5 py-0.5 text-[11px] hover:border-primary/50">
              <TokenLogo src={t.logoUrl} symbol={t.symbol} size={14} />${t.symbol}
            </Link>
          </Tip>
        ))}
        {p.unresolved?.map((s) => (
          <Tip key={s} content="Cashtag not matched to a tracked token (ambiguous or unknown)">
            <span className="rounded border border-dashed px-1.5 py-0.5 text-[11px] text-muted-foreground">${s}</span>
          </Tip>
        ))}
        {eng && (eng.likes || eng.comments || eng.views) ? (
          <span className="ml-auto text-[11px] text-muted-foreground">
            {eng.likes != null && `♥ ${fmtNum(eng.likes)}`} {eng.comments != null && `· 💬 ${fmtNum(eng.comments)}`} {eng.views != null && `· 👁 ${fmtNum(eng.views)}`}
          </span>
        ) : null}
      </div>
    </li>
  );
}
