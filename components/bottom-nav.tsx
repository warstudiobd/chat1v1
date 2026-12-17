"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ShoppingBag, UserRound } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";

const tabs = [
  { href: "/home", key: "navRooms" as const, icon: Home },
  { href: "/shop", key: "navShop" as const, icon: ShoppingBag },
  { href: "/me", key: "navMe" as const, icon: UserRound },
];

export function BottomNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  return (
    <nav className="fixed inset-x-0 bottom-3 z-40 px-4 pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-sm justify-around rounded-full border border-border bg-card/95 p-1.5 shadow-lg backdrop-blur">
        {tabs.map(({ href, key, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                className={`flex flex-col items-center gap-0.5 rounded-full py-2 text-[11px] font-medium transition ${
                  active ? "bg-primary/12 text-primary" : "text-muted-foreground"
                }`}
              >
                <Icon className="h-5 w-5" />
                {t(key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
