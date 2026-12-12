"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Radar } from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV } from "./nav";

export function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2 px-1">
      <span className="grid h-7 w-7 place-items-center rounded-md bg-primary/15 text-primary">
        <Radar className="h-4 w-4" />
      </span>
      <span className="text-sm font-semibold tracking-tight">
        Meme<span className="text-primary">Radar</span>
      </span>
    </Link>
  );
}

export function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <nav className="flex flex-col gap-0.5">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
              active && "bg-accent text-foreground",
            )}
          >
            <Icon className={cn("h-4 w-4", active && "text-primary")} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col gap-6 border-r bg-panel px-3 py-4 lg:flex">
      <Brand />
      <NavLinks />
      <div className="mt-auto rounded-md border bg-panel-2 p-3 text-[11px] leading-relaxed text-muted-foreground">
        Research tool only. No trading, no wallets, no keys. Nothing here is financial advice or a safety guarantee.
      </div>
    </aside>
  );
}
