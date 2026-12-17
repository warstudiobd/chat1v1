"use client";

import { useSession } from "@/components/session";

export default function MePage() {
  const { user, logout } = useSession();
  if (!user) return null;

  const stats = [
    { label: "Coins", value: user.coinBalance },
    { label: "Diamonds", value: user.diamondBalance },
    { label: "Wealth Lv", value: String(user.wealthLevel) },
    { label: "Charm Lv", value: String(user.charmLevel) },
  ];

  return (
    <main className="px-4 pt-6">
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/20 text-xl font-bold text-primary">
          {user.username.slice(0, 2).toUpperCase()}
        </div>
        <div>
          <h1 className="text-lg font-bold text-foreground">{user.username}</h1>
          <p className="text-xs text-muted-foreground">ID {user.uid}</p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl bg-card p-4">
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="mt-1 text-lg font-semibold text-card-foreground">{s.value}</p>
          </div>
        ))}
      </div>

      <button onClick={logout} className="mt-8 h-11 w-full rounded-xl border border-border text-sm text-muted-foreground">
        Log out
      </button>
    </main>
  );
}
