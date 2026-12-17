"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Mic } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useSession } from "@/components/session";
import { useI18n } from "@/components/i18n-provider";
import type { CmsConfig, CmsRow, RoomSummary } from "@/lib/types";

const SEAT_OPTIONS = [8, 10, 12, 16];

export default function HomePage() {
  const { t } = useI18n();
  const { user } = useSession();
  const router = useRouter();
  const [cms, setCms] = useState<CmsConfig>({});
  const [tab, setTab] = useState<string | null>(null);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    api<CmsConfig>("/api/cms/config")
      .then(setCms)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  const loadRooms = useCallback(() => {
    const qs = tab ? `?categoryId=${encodeURIComponent(tab)}` : "";
    api<RoomSummary[]>(`/api/rooms${qs}`)
      .then(setRooms)
      .catch((err) => setError(errorMessage(err)));
  }, [tab]);

  useEffect(() => {
    loadRooms();
    const timer = setInterval(loadRooms, 15000);
    return () => clearInterval(timer);
  }, [loadRooms]);

  const tabs = cms.HOME_TAB ?? [];
  const banners = cms.BANNER ?? [];

  return (
    <main className="min-h-dvh pb-6">
      <header className="sticky top-0 z-30 flex items-center justify-between bg-background/90 px-5 pb-3 pt-5 backdrop-blur">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent text-sm font-bold text-primary-foreground shadow-sm">
            L
          </span>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{t("welcomeBack")}</p>
            <h1 className="text-base font-semibold text-foreground">{user?.username}</h1>
          </div>
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground shadow-sm">
          <span className="h-2 w-2 rounded-full bg-accent" />
          {user?.coinBalance} {t("coins")}
        </div>
      </header>

      {banners.length > 0 && (
        <section className="flex gap-3 overflow-x-auto px-5 pb-1 pt-1">
          {banners.map((b: CmsRow) => (
            <div
              key={b.id}
              className="relative min-w-[280px] overflow-hidden rounded-3xl bg-gradient-to-br from-primary/90 via-primary to-accent p-5 text-sm font-medium text-primary-foreground shadow-md"
            >
              <span className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/15" />
              <span className="absolute -bottom-8 right-10 h-16 w-16 rounded-full bg-white/10" />
              <p className="relative">{b.title}</p>
            </div>
          ))}
        </section>
      )}

      <nav className="no-scrollbar mt-4 flex gap-2 overflow-x-auto px-5">
        <TabButton active={tab === null} onClick={() => setTab(null)} label={t("all")} />
        {tabs.map((t) => (
          <TabButton key={t.id} active={tab === t.id} onClick={() => setTab(t.id)} label={t.title} />
        ))}
      </nav>

      <div className="mt-5 flex items-center justify-between px-5">
        <h2 className="text-base font-semibold text-foreground">{t("liveRooms")}</h2>
        <button
          onClick={() => setCreating((v) => !v)}
          className="flex items-center gap-1 rounded-full bg-foreground px-3.5 py-1.5 text-sm font-medium text-background shadow-sm"
        >
          <Plus className="h-4 w-4" /> {t("create")}
        </button>
      </div>

      {creating && (
        <CreateRoomForm
          tags={cms.ROOM_TAG ?? []}
          onCreated={(id) => router.push(`/room/${id}`)}
          onError={setError}
        />
      )}

      {error && <p className="px-5 pt-3 text-sm text-destructive">{error}</p>}

      <ul className="mt-3 grid grid-cols-2 gap-3 px-5">
        {rooms.map((r) => (
          <li key={r.id}>
            <Link
              href={`/room/${r.id}`}
              className="block overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition active:scale-[0.98]"
            >
              <div className="relative flex aspect-[4/3] items-end justify-between bg-gradient-to-br from-secondary via-background to-muted p-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-card/90 text-primary shadow-sm">
                  <Mic className="h-5 w-5" />
                </span>
                <span className="flex items-center gap-1 rounded-full bg-foreground/80 px-2 py-0.5 text-[11px] font-medium text-background">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                  {r.viewerCount}
                </span>
              </div>
              <div className="p-3">
                <p className="truncate text-sm font-semibold text-card-foreground">{r.title}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {r.owner.username}
                  {r.category ? ` · ${r.category.title}` : ""}
                </p>
              </div>
            </Link>
          </li>
        ))}
        {rooms.length === 0 && !error && (
          <li className="col-span-2 rounded-3xl border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
            {t("noRooms")}
          </li>
        )}
      </ul>
    </main>
  );
}

function TabButton({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm transition ${
        active ? "bg-primary text-primary-foreground shadow-sm" : "border border-border bg-card text-muted-foreground"
      }`}
    >
      {label}
    </button>
  );
}

function CreateRoomForm({
  tags,
  onCreated,
  onError,
}: {
  tags: CmsRow[];
  onCreated: (id: string) => void;
  onError: (msg: string) => void;
}) {
  const { t } = useI18n();
  const [title, setTitle] = useState("");
  const [seatCount, setSeatCount] = useState(8);
  const [categoryId, setCategoryId] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const room = await api<{ id: string }>("/api/rooms", {
        body: { title, seatCount, ...(categoryId ? { categoryId } : {}) },
      });
      onCreated(room.id);
    } catch (err) {
      onError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mx-4 mt-3 grid gap-3 rounded-2xl bg-card p-4">
      <input
        required
        maxLength={60}
        placeholder={t("roomTitle")}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="h-11 rounded-xl border border-border bg-background px-3"
      />
      <div className="grid grid-cols-2 gap-3">
        <select
          value={seatCount}
          onChange={(e) => setSeatCount(Number(e.target.value))}
          className="h-11 rounded-xl border border-border bg-background px-3"
        >
          {SEAT_OPTIONS.map((n) => (
            <option key={n} value={n}>
              {t("seatsCount", { count: n })}
            </option>
          ))}
        </select>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="h-11 rounded-xl border border-border bg-background px-3"
        >
          <option value="">{t("noTag")}</option>
          {tags.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>
      </div>
      <button disabled={busy} className="h-11 rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-60">
        {busy ? t("creating") : t("startRoom")}
      </button>
    </form>
  );
}
