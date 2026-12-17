"use client";

import { useSession } from "@/components/session";
import { useI18n } from "@/components/i18n-provider";
import { LOCALES, isLocale } from "@/lib/i18n";

export default function MePage() {
  const { user, logout } = useSession();
  const { t, locale, setLocale } = useI18n();
  if (!user) return null;

  const stats = [
    { label: t("coinsLabel"), value: user.coinBalance },
    { label: t("diamondsLabel"), value: user.diamondBalance },
    { label: t("wealthLevel"), value: String(user.wealthLevel) },
    { label: t("charmLevel"), value: String(user.charmLevel) },
  ];

  return (
    <main className="px-4 pt-6">
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/20 text-xl font-bold text-primary">
          {user.username.slice(0, 2).toUpperCase()}
        </div>
        <div>
          <h1 className="text-lg font-bold text-foreground">{user.username}</h1>
          <p className="text-xs text-muted-foreground">{t("idLabel", { uid: user.uid })}</p>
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

      <label className="mt-6 block text-sm text-muted-foreground" htmlFor="language">
        {t("language")}
      </label>
      <select
        id="language"
        value={locale}
        onChange={(e) => {
          if (isLocale(e.target.value)) setLocale(e.target.value);
        }}
        className="mt-1 h-11 w-full rounded-xl border border-border bg-card px-3 text-foreground"
      >
        {LOCALES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.name}
          </option>
        ))}
      </select>

      <button onClick={logout} className="mt-8 h-11 w-full rounded-xl border border-border text-sm text-muted-foreground">
        {t("logOut")}
      </button>
    </main>
  );
}
