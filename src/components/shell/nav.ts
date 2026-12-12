import { LayoutDashboard, Rocket, Flame, MessagesSquare, Newspaper, ShieldAlert, Star, Compass, Settings, FlaskConical } from "lucide-react";

export const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/new-launches", label: "New Coin Discovery", icon: Rocket },
  { href: "/trending-early", label: "Trending Early", icon: Flame },
  { href: "/social", label: "Social Radar", icon: MessagesSquare },
  { href: "/news", label: "News", icon: Newspaper },
  { href: "/risk", label: "Risk Scanner", icon: ShieldAlert },
  { href: "/paper", label: "Paper Trading", icon: FlaskConical },
  { href: "/watchlist", label: "Watchlist & Alerts", icon: Star },
  { href: "/explorer", label: "Token Explorer", icon: Compass },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;
