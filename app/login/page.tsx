"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, errorMessage, setToken } from "@/lib/api";
import type { User } from "@/lib/types";
import { useI18n } from "@/components/i18n-provider";

type AuthResponse = { token: string; user: User };

export default function LoginPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finish = (res: AuthResponse) => {
    setToken(res.token);
    router.replace("/home");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const path = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body =
        mode === "login"
          ? { username, password }
          : { username, password, ...(email ? { email } : {}) };
      finish(await api<AuthResponse>(path, { body }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const guest = async () => {
    setBusy(true);
    setError(null);
    try {
      finish(await api<AuthResponse>("/api/auth/guest", { body: {} }));
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-md flex-col justify-center overflow-hidden px-6 py-10">
      {/* Battlefield background picture. Decorative only. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/login-battlefield.gif" alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
      <span className="pointer-events-none absolute inset-0 bg-foreground/15" />

      <div className="relative text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-primary to-accent text-2xl font-bold text-primary-foreground shadow-lg">
          L
        </span>
        <h1 className="mt-4 text-2xl font-semibold text-[hsl(46_100%_86%)] drop-shadow-lg">{t("appName")}</h1>
        <p className="mt-1 text-sm text-[hsl(46_100%_86%)]/90 drop-shadow">{t("tagline")}</p>
      </div>

      <div className="relative mt-8 rounded-[28px] border border-violet-300/70 bg-card/85 p-5 shadow-xl backdrop-blur-md">
        <div className="grid grid-cols-2 gap-1 rounded-full bg-background p-1 text-sm">
          {(["login", "register"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`h-10 rounded-full font-medium transition ${
                mode === m ? "bg-foreground text-background shadow-sm" : "text-muted-foreground"
              }`}
            >
              {m === "login" ? t("login") : t("signUp")}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="mt-5 flex flex-col gap-3">
          <input
            required
            minLength={3}
            placeholder={t("username")}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="h-12 rounded-2xl border border-border bg-background px-4 text-foreground placeholder:text-muted-foreground"
          />
          <input
            required
            type="password"
            minLength={mode === "register" ? 8 : 1}
            placeholder={t("password")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-12 rounded-2xl border border-border bg-background px-4 text-foreground placeholder:text-muted-foreground"
          />
          {mode === "register" && (
            <input
              type="email"
              placeholder={t("emailOptional")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12 rounded-2xl border border-border bg-background px-4 text-foreground placeholder:text-muted-foreground"
            />
          )}
          {error && <p className="rounded-2xl bg-destructive/10 px-4 py-2 text-sm text-destructive">{error}</p>}
          <button
            disabled={busy}
            className="mt-1 h-12 rounded-2xl bg-primary font-semibold text-primary-foreground shadow-md transition active:scale-[0.98] disabled:opacity-60"
          >
            {busy ? t("pleaseWait") : mode === "login" ? t("login") : t("createAccount")}
          </button>
        </form>
      </div>

      <button
        onClick={guest}
        disabled={busy}
        className="relative mt-4 h-12 rounded-2xl border border-violet-300/70 bg-card/75 text-sm font-medium text-muted-foreground backdrop-blur-md disabled:opacity-60"
      >
        {t("continueAsGuest")}
      </button>
    </main>
  );
}
