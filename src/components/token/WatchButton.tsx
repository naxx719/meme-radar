"use client";
import { Star } from "lucide-react";
import { toast } from "sonner";
import useSWR, { mutate } from "swr";
import { fetcher, send } from "@/lib/api";
import { cn } from "@/lib/utils";

interface WL {
  items: { id: string; name: string; items: { id: string; token: { id: string } }[] }[];
}

/** Star toggle that adds/removes a token from the first watchlist. */
export function WatchButton({ tokenId, className }: { tokenId: string; className?: string }) {
  const { data } = useSWR<WL>("/api/watchlists", fetcher, { revalidateOnFocus: false });
  const list = data?.items[0];
  const item = data?.items.flatMap((l) => l.items.map((i) => ({ ...i, listId: l.id }))).find((i) => i.token.id === tokenId);
  const on = !!item;
  return (
    <button
      type="button"
      aria-label={on ? "Remove from watchlist" : "Add to watchlist"}
      className={cn("rounded p-1 text-muted-foreground hover:bg-accent hover:text-warn", on && "text-warn", className)}
      onClick={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        try {
          if (item) await send(`/api/watchlists/${item.listId}/items/${item.id}`, "DELETE");
          else if (list) await send(`/api/watchlists/${list.id}/items`, "POST", { tokenId });
          else {
            const fresh = await fetcher<WL>("/api/watchlists");
            await send(`/api/watchlists/${fresh.items[0].id}/items`, "POST", { tokenId });
          }
          mutate("/api/watchlists");
          toast(on ? "Removed from watchlist" : "Added to watchlist");
        } catch (err) {
          toast.error((err as Error).message);
        }
      }}
    >
      <Star className={cn("h-3.5 w-3.5", on && "fill-current")} />
    </button>
  );
}
