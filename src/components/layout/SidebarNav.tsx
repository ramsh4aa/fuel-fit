"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, PlayCircle, Video, Mic, BarChart2, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Dashboard", icon: Home, href: "/" },
  { label: "AI Pose Coach", icon: Video, href: "/coach" },
  { label: "Workout Library", icon: PlayCircle, href: "/library" },
  { label: "Voice Logger", icon: Mic, href: "/log" },
  { label: "Progress Stats", icon: BarChart2, href: "/progress" },
];

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex flex-col w-64 border-r h-screen fixed left-0 top-0 bg-card p-4 space-y-6">
      <div className="flex items-center gap-2 px-2 py-4 mb-4">
        <div className="bg-primary p-1.5 rounded-lg">
          <Zap className="h-6 w-6 text-primary-foreground fill-current" />
        </div>
        <span className="text-xl font-bold tracking-tight text-primary">FuelFit</span>
      </div>
      
      <nav className="flex-1 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
                isActive 
                  ? "bg-primary text-primary-foreground" 
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t pt-4 px-2">
        <p className="text-xs text-muted-foreground text-center">FuelFit v1.0 • Personal Wellness</p>
      </div>
    </aside>
  );
}