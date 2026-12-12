import { LayoutDashboard, Rocket, Flame, MessagesSquare, Newspaper, ShieldAlert, Star, Compass, Settings } from "lucide-react";

export const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/new-launches", label: "New Launches", icon: Rocket },
  { href: "/trending-early", label: "Trending Early", icon: Flame },
  { href: "/social", label: "Social Intelligence", icon: MessagesSquare },
  { href: "/news", label: "News", icon: Newspaper },
  { href: "/risk", label: "Risk Scanner", icon: ShieldAlert },
  { href: "/watchlist", label: "Watchlist", icon: Star },
  { href: "/explorer", label: "Token Explorer", icon: Compass },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;
