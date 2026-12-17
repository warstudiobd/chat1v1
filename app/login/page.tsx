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
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-foreground">{t("appName")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("tagline")}</p>
      </div>

      <div className="grid grid-cols-2 rounded-xl bg-card p-1 text-sm">
        {(["login", "register"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`h-10 rounded-lg ${mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
          >
            {m === "login" ? t("login") : t("signUp")}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="flex flex-col gap-3">
        <input
          required
          minLength={3}
          placeholder={t("username")}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="h-12 rounded-xl border border-border bg-card px-4"
        />
        <input
          required
          type="password"
          minLength={mode === "register" ? 8 : 1}
          placeholder={t("password")}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="h-12 rounded-xl border border-border bg-card px-4"
        />
        {mode === "register" && (
          <input
            type="email"
            placeholder={t("emailOptional")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-12 rounded-xl border border-border bg-card px-4"
          />
        )}
        {error && <p className="text-sm text-destructive">{error}</p>}
        <button disabled={busy} className="h-12 rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-60">
          {busy ? t("pleaseWait") : mode === "login" ? t("login") : t("createAccount")}
        </button>
      </form>

      <button onClick={guest} disabled={busy} className="h-12 rounded-xl border border-border text-sm text-muted-foreground disabled:opacity-60">
        {t("continueAsGuest")}
      </button>
    </main>
  );
}
