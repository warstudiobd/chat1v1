"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Palette } from "lucide-react";
import { Gem, Languages, LogOut, ShoppingBag, Wallet, Sparkles, BadgeCheck } from "lucide-react";
import { api } from "@/lib/api";
import type { InventoryEntry } from "@/lib/types";
import { useSession } from "@/components/session";
import { useI18n } from "@/components/i18n-provider";
import { LOCALES, isLocale } from "@/lib/i18n";

export default function MePage() {
  const { user, logout } = useSession();
  const { t, locale, setLocale } = useI18n();
  const [equipped, setEquipped] = useState<InventoryEntry[]>([]);
  useEffect(() => {
    api<InventoryEntry[]>("/api/store/bag")
      .then((bag) => setEquipped(bag.filter((e) => e.isEquipped)))
      .catch(() => setEquipped([]));
  }, []);
  if (!user) return null;

  const styles = [
    { id: "soft", label: "Soft glass" },
    { id: "neon", label: "Neon night" },
    { id: "playful", label: "Playful" },
  ] as const;
  const [style, setStyle] = useState<string>("soft");
  useEffect(() => {
    setStyle(window.localStorage.getItem("lol.style") ?? "soft");
  }, []);
  const pickStyle = (id: string) => {
    setStyle(id);
    window.localStorage.setItem("lol.style", id);
    if (id === "soft") delete document.documentElement.dataset.style;
    else document.documentElement.dataset.style = id;
  };

  const levels = [
    { label: t("wealthLevel"), value: user.wealthLevel },
    { label: t("charmLevel"), value: user.charmLevel },
  ];

  return (
    <main className="min-h-dvh px-5 pb-6 pt-6">
      {/* Profile hero */}
      <section className="relative overflow-hidden rounded-[28px] border border-border bg-card p-5 shadow-sm">
        <span className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-primary/15" />
        <span className="pointer-events-none absolute -bottom-12 -left-6 h-32 w-32 rounded-full bg-accent/15" />
        <div className="relative flex items-center gap-4">
          <div className="flex h-18 w-18 shrink-0 items-center justify-center rounded-[26px] bg-gradient-to-br from-primary to-accent p-[3px] shadow-md">
            <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-[23px] bg-card text-xl font-bold text-primary">
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                user.username.slice(0, 2).toUpperCase()
              )}
            </div>
          </div>
          <div className="min-w-0">
            <h1 className="ink-gradient truncate text-lg font-bold">{user.username}</h1>
            <span className="mt-1 inline-block rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
              {t("idLabel", { uid: user.uid })}
            </span>
          </div>
        </div>
        <div className="relative mt-5 grid grid-cols-2 gap-2">
          {levels.map((l) => (
            <div key={l.label} className="flex items-center justify-between rounded-2xl bg-background/70 px-3 py-2.5">
              <span className="text-xs text-muted-foreground">{l.label}</span>
              <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-primary px-2 text-xs font-bold text-primary-foreground">
                Lv {l.value}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Badges: equipped items from the real bag */}
      <section className="glass mt-4 rounded-3xl p-4">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
          <BadgeCheck className="h-4 w-4 text-accent" /> {t("myBag")}
        </h2>
        {equipped.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t("notEquipped")}</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {equipped.map((e) => (
              <li key={e.id} className="rounded-full bg-primary/15 px-3 py-1 text-xs font-medium text-primary">
                {e.item.name}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="glass mt-4 rounded-3xl p-4">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
          <Palette className="h-4 w-4 text-primary" /> Style
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {styles.map((s) => (
            <button
              key={s.id}
              onClick={() => pickStyle(s.id)}
              className={`press rounded-2xl px-2 py-2.5 text-xs font-medium ${
                style === s.id ? "bg-primary text-primary-foreground glow-primary" : "bg-background/70 text-muted-foreground"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </section>

      {/* Wallet */}
      <section className="mt-4 rounded-[28px] bg-foreground p-5 text-background shadow-md">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-background/70">
            <Wallet className="h-4 w-4" /> {t("wallet")}
          </p>
          <Link
            href="/shop#recharge"
            className="rounded-full bg-background px-3.5 py-1.5 text-xs font-semibold text-foreground"
          >
            {t("recharge")}
          </Link>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <div>
            <p className="text-2xl font-semibold tabular-nums">{user.coinBalance}</p>
            <p className="text-xs text-background/70">{t("coinsLabel")}</p>
          </div>
          <div>
            <p className="flex items-center gap-1 text-2xl font-semibold tabular-nums">
              <Gem className="h-5 w-5 text-accent" />
              {user.diamondBalance}
            </p>
            <p className="text-xs text-background/70">{t("diamondsLabel")}</p>
          </div>
        </div>
      </section>

      {/* Quick tools */}
      <section className="mt-6">
        <h2 className="mb-3 text-sm font-semibold text-foreground">{t("tools")}</h2>
        <div className="grid grid-cols-4 gap-3 text-center text-[11px] text-muted-foreground">
          <Link href="/shop" className="flex flex-col items-center gap-2">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-card text-primary shadow-sm">
              <ShoppingBag className="h-5 w-5" />
            </span>
            {t("myBag")}
          </Link>
          <Link href="/shop#recharge" className="flex flex-col items-center gap-2">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-card text-accent shadow-sm">
              <Sparkles className="h-5 w-5" />
            </span>
            {t("recharge")}
          </Link>
          <a href="#language" className="flex flex-col items-center gap-2">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-card text-foreground shadow-sm">
              <Languages className="h-5 w-5" />
            </span>
            {t("language")}
          </a>
          <button onClick={logout} className="press flex flex-col items-center gap-2">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-card text-destructive shadow-sm">
              <LogOut className="h-5 w-5" />
            </span>
            {t("logOut")}
          </button>
        </div>
      </section>

      <section id="language" className="mt-6 rounded-3xl border border-border bg-card p-4 shadow-sm">
        <label className="text-sm font-medium text-foreground" htmlFor="language-select">
          {t("language")}
        </label>
        <select
          id="language-select"
          value={locale}
          onChange={(e) => {
            if (isLocale(e.target.value)) setLocale(e.target.value);
          }}
          className="mt-2 h-11 w-full rounded-2xl border border-border bg-background px-3 text-foreground"
        >
          {LOCALES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.name}
            </option>
          ))}
        </select>
      </section>
    </main>
  );
}
