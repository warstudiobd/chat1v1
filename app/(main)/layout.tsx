"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { BottomNav } from "@/components/bottom-nav";
import { SessionProvider, useSession } from "@/components/session";

function Gate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useSession();
  const pathname = usePathname();
  const inRoom = pathname.startsWith("/room/");
  useEffect(() => {
    const saved = window.localStorage.getItem("lol.style");
    if (saved) document.documentElement.dataset.style = saved;
  }, []);

  if (loading || !user) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3">
        <span className="flex h-12 w-12 animate-pulse items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent text-lg font-bold text-primary-foreground">
          L
        </span>
        <p className="text-xs text-muted-foreground">Lol : Voice Chat</p>
      </div>
    );
  }
  return (
    <div className={`mx-auto min-h-dvh max-w-md ${inRoom ? "" : "pb-28"}`}>
      {children}
      {!inRoom && <BottomNav />}
    </div>
  );
}

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <Gate>{children}</Gate>
    </SessionProvider>
  );
}
