"use client";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { useLive } from "./LiveProvider";
import { SearchBox } from "./SearchBox";
import { NotificationBell } from "./NotificationBell";
import { Brand, NavLinks } from "./Sidebar";
import { Tip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export function Topbar() {
  const { connected } = useLive();
  const [menu, setMenu] = useState(false);
  return (
    <>
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b bg-background/85 px-3 backdrop-blur md:px-5">
        <button className="grid h-9 w-9 place-items-center rounded-md border lg:hidden" onClick={() => setMenu(true)} aria-label="Open navigation">
          <Menu className="h-4 w-4" />
        </button>
        <div className="lg:hidden">
          <Brand />
        </div>
        <SearchBox className="ml-auto w-full max-w-md lg:ml-0" />
        <div className="ml-auto flex items-center gap-2">
          <Tip content={connected ? "Live stream connected. Prices refresh as the worker records new data." : "Live stream disconnected. Retrying automatically."}>
            <span className="hidden items-center gap-1.5 rounded-md border bg-panel-2 px-2 py-1.5 text-[11px] text-muted-foreground sm:inline-flex">
              <span className={cn("h-1.5 w-1.5 rounded-full", connected ? "bg-up animate-pulse2" : "bg-down")} />
              {connected ? "Live" : "Offline"}
            </span>
          </Tip>
          <NotificationBell />
        </div>
      </header>
      {menu && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMenu(false)} />
          <div className="absolute inset-y-0 left-0 flex w-64 flex-col gap-6 border-r bg-panel p-4 animate-in slide-in-from-left">
            <div className="flex items-center justify-between">
              <Brand />
              <button onClick={() => setMenu(false)} aria-label="Close navigation">
                <X className="h-4 w-4" />
              </button>
            </div>
            <NavLinks onNavigate={() => setMenu(false)} />
          </div>
        </div>
      )}
    </>
  );
}
