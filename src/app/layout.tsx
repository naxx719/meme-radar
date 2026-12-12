import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Toaster } from "sonner";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LiveProvider } from "@/components/shell/LiveProvider";
import { Sidebar } from "@/components/shell/Sidebar";
import { Topbar } from "@/components/shell/Topbar";

export const metadata: Metadata = {
  title: { default: "MemeRadar: memecoin research terminal", template: "%s · MemeRadar" },
  description: "Early discovery, market data, social attention, risk signals and news for memecoins. Research only; not financial advice.",
};

export const viewport: Viewport = { themeColor: "#0a0b0d", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <TooltipProvider delayDuration={150}>
          <LiveProvider>
            <div className="flex">
              <Sidebar />
              <div className="flex min-w-0 flex-1 flex-col">
                <Topbar />
                <main className="mx-auto w-full max-w-[1600px] flex-1 px-3 py-5 md:px-6">{children}</main>
                <footer className="border-t px-6 py-4 text-[11px] text-muted-foreground">
                  MemeRadar is a research tool. Data comes from third-party providers and may be delayed, incomplete or wrong. Risk labels describe detected signals only; they never mean a token is safe. Nothing here is financial advice.
                </footer>
              </div>
            </div>
          </LiveProvider>
        </TooltipProvider>
        <Toaster theme="dark" position="bottom-right" toastOptions={{ className: "!bg-popover !border-border !text-foreground" }} />
      </body>
    </html>
  );
}
