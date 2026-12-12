"use client";
import { SourceClassBadge } from "@/app/social/radar";
import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, Bot, ExternalLink, Layers, Newspaper, Search } from "lucide-react";
import { useApi, qs } from "@/lib/api";
import type { SourceStatus } from "@/lib/types";
import { fmtTimeAgo, fmtDateTime } from "@/lib/format";
import { NEWS_CATEGORY_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/shell/PageHeader";
import { Pager, useQueryState } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tip } from "@/components/ui/tooltip";
import { EmptyState, ErrorState, SourcePill, TableSkeleton } from "@/components/states";
import { TokenLogo, tokenHref } from "@/components/token/bits";

interface Article {
  id: string;
  url: string;
  source: string;
  sourceType: string;
  title: string;
  summary: string | null;
  aiSummary: string | null;
  category: string;
  categoryMethod: string;
  imageUrl: string | null;
  publishedAt: string;
  duplicateOfId: string | null;
  duplicateCount: number;
  misleadingFlags: string[];
  credibility: number;
  tokens: { id: string; symbol: string; chainId: string; address: string; logoUrl: string | null; matchType: string }[];
}
interface Resp {
  total: number;
  page: number;
  pageSize: number;
  categoryCounts: Record<string, number>;
  sources: SourceStatus[];
  ai: { enabled: boolean; reason?: string };
  items: Article[];
}

export function View() {
  const [category, setCategory] = useQueryState("category");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [dups, setDups] = useState(false);
  const [page, setPage] = useState(1);
  const { data, error, isLoading, mutate } = useApi<Resp>(`/api/news${qs({ category, q: query, duplicates: dups ? "1" : "", page })}`, { refreshInterval: 60000 });

  return (
    <div className="space-y-4">
      <PageHeader
        title="News Center"
        description="Crypto news from RSS feeds and aggregators, categorised and de-duplicated: the same story from several outlets appears once, with a count. Items that look promotional, unverified or sensational are flagged. Summaries marked AI are machine-generated from the article snippet; read the source before relying on them."
      />
      {data && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] text-muted-foreground">Sources:</span>
          {data.sources.map((s) => <SourcePill key={s.id} s={s} />)}
          {!data.ai.enabled && <span className="text-[11px] text-muted-foreground">· AI summaries off ({data.ai.reason})</span>}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1">
          <CatButton active={!category} onClick={() => { setCategory(""); setPage(1); }} label="All" />
          {Object.entries(NEWS_CATEGORY_LABELS).map(([k, l]) => (
            <CatButton key={k} active={category === k} onClick={() => { setCategory(k); setPage(1); }} label={l} count={data?.categoryCounts[k]} />
          ))}
        </div>
        <form
          className="relative ml-auto w-full max-w-xs"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(q);
            setPage(1);
          }}
        >
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search headlines" className="pl-8" />
        </form>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <Switch checked={dups} onCheckedChange={(v) => { setDups(v); setPage(1); }} /> Show duplicates
        </label>
      </div>
      <div className="panel overflow-hidden">
        {error && !data ? (
          <ErrorState error={error} retry={() => mutate()} />
        ) : isLoading && !data ? (
          <TableSkeleton rows={10} />
        ) : !data?.items.length ? (
          <EmptyState icon={Newspaper} title="No articles" description="News appears after the RSS job runs (every 10 minutes by default). Check Settings if sources show as failing." />
        ) : (
          <>
            <ul className="divide-y">
              {data.items.map((a) => <ArticleRow key={a.id} a={a} />)}
            </ul>
            <Pager page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
          </>
        )}
      </div>
    </div>
  );
}

function CatButton({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count?: number }) {
  return (
    <button onClick={onClick} className={cn("rounded-md border px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground", active && "border-primary/50 bg-primary/10 text-foreground")}>
      {label}
      {count ? <span className="ml-1 text-[10px] text-muted-foreground">{count}</span> : null}
    </button>
  );
}

function ArticleRow({ a }: { a: Article }) {
  const cred = a.credibility >= 0.75 ? "Established outlet" : a.credibility >= 0.5 ? "Known source" : "Low-credibility or unknown source";
  return (
    <li className={cn("flex gap-3 px-3 py-3", a.duplicateOfId && "opacity-60")}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
          <Badge variant={a.category === "SECURITY_INCIDENT" ? "down" : a.category === "REGULATORY" ? "warn" : "default"} className="text-[10px]">
            {NEWS_CATEGORY_LABELS[a.category] ?? a.category}
          </Badge>
          <SourceClassBadge c={["reddit", "x", "youtube", "telegram", "discord"].includes(a.sourceType) || a.misleadingFlags.length > 0 || a.credibility < 0.5 ? "unverified" : "published"} />
          <Tip content={`${cred} (credibility ${Math.round(a.credibility * 100)}%). Based on a static source list, not fact-checking.`}>
            <span className={cn(a.credibility < 0.5 && "text-warn")}>{a.source}</span>
          </Tip>
          <Tip content={fmtDateTime(a.publishedAt)}>
            <span>· {fmtTimeAgo(a.publishedAt)}</span>
          </Tip>
          {a.duplicateCount > 0 && (
            <Badge variant="info" className="text-[10px]">
              <Layers className="h-3 w-3" /> {a.duplicateCount + 1} outlets
            </Badge>
          )}
          {a.duplicateOfId && <Badge className="text-[10px]">duplicate</Badge>}
        </div>
        <a href={a.url} target="_blank" rel="noopener noreferrer" className="mt-1 block text-[14px] font-medium leading-snug hover:text-primary">
          {a.title} <ExternalLink className="inline h-3 w-3 opacity-60" />
        </a>
        {a.aiSummary ? (
          <p className="mt-1 text-[12.5px] text-foreground/80">
            <Tip content="Machine-generated summary of the feed snippet. It may omit context; open the source.">
              <span className="mr-1 inline-flex items-center gap-0.5 rounded bg-info/15 px-1 text-[10px] text-info">
                <Bot className="h-3 w-3" /> AI
              </span>
            </Tip>
            {a.aiSummary}
          </p>
        ) : (
          a.summary && <p className="mt-1 line-clamp-2 text-[12.5px] text-muted-foreground">{a.summary}</p>
        )}
        {a.misleadingFlags.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {a.misleadingFlags.map((f) => (
              <span key={f} className="inline-flex items-center gap-1 rounded border border-warn/40 bg-warn/10 px-1.5 py-0.5 text-[10px] text-warn">
                <AlertTriangle className="h-3 w-3" /> {f}
              </span>
            ))}
          </div>
        )}
        {a.tokens.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {a.tokens.map((t) => (
              <Link key={t.id} href={tokenHref(t)} className="inline-flex items-center gap-1 rounded border bg-panel-2 px-1.5 py-0.5 text-[11px] hover:border-primary/50">
                <TokenLogo src={t.logoUrl} symbol={t.symbol} size={14} />${t.symbol}
              </Link>
            ))}
          </div>
        )}
      </div>
      {a.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={a.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="hidden h-16 w-24 shrink-0 rounded object-cover sm:block" />
      )}
    </li>
  );
}
