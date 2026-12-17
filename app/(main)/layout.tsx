"use client";

import { usePathname } from "next/navigation";
import { BottomNav } from "@/components/bottom-nav";
import { SessionProvider, useSession } from "@/components/session";

function Gate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useSession();
  const pathname = usePathname();
  const inRoom = pathname.startsWith("/room/");

  if (loading || !user) {
    return <div className="flex min-h-dvh items-center justify-center text-muted-foreground">Loading...</div>;
  }
  return (
    <div className={`mx-auto min-h-dvh max-w-md ${inRoom ? "" : "pb-20"}`}>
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
