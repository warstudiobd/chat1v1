"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Users, Mic } from "lucide-react";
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
    <main className="pb-6">
      <header className="flex items-center justify-between px-4 pt-6">
        <div>
          <p className="text-xs text-muted-foreground">{t("welcomeBack")}</p>
          <h1 className="text-lg font-bold text-foreground">{user?.username}</h1>
        </div>
        <div className="rounded-full bg-card px-3 py-1 text-sm text-foreground">
          {user?.coinBalance} {t("coins")}
        </div>
      </header>

      {banners.length > 0 && (
        <section className="mt-4 flex gap-3 overflow-x-auto px-4 pb-1">
          {banners.map((b: CmsRow) => (
            <div key={b.id} className="min-w-[260px] rounded-2xl bg-card p-4 text-sm text-card-foreground">
              {b.title}
            </div>
          ))}
        </section>
      )}

      <nav className="mt-4 flex gap-2 overflow-x-auto px-4">
        <TabButton active={tab === null} onClick={() => setTab(null)} label={t("all")} />
        {tabs.map((t) => (
          <TabButton key={t.id} active={tab === t.id} onClick={() => setTab(t.id)} label={t.title} />
        ))}
      </nav>

      <div className="mt-4 flex items-center justify-between px-4">
        <h2 className="text-base font-semibold text-foreground">{t("liveRooms")}</h2>
        <button
          onClick={() => setCreating((v) => !v)}
          className="flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-sm text-primary-foreground"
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

      {error && <p className="px-4 pt-3 text-sm text-destructive">{error}</p>}

      <ul className="mt-3 grid gap-3 px-4">
        {rooms.map((r) => (
          <li key={r.id}>
            <Link href={`/room/${r.id}`} className="flex items-center gap-3 rounded-2xl bg-card p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/20">
                <Mic className="h-6 w-6 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-card-foreground">{r.title}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {t("host")}: {r.owner.username}
                  {r.category ? ` · ${r.category.title}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Users className="h-3.5 w-3.5" />
                {r.viewerCount}
              </div>
            </Link>
          </li>
        ))}
        {rooms.length === 0 && !error && (
          <li className="py-10 text-center text-sm text-muted-foreground">{t("noRooms")}</li>
        )}
      </ul>
    </main>
  );
}

function TabButton({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm ${
        active ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground"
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
