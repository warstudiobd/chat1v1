"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mic, Plus, Users } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useSession } from "@/components/session";
import { useI18n } from "@/components/i18n-provider";
import type { CmsConfig, CmsRow, RoomSummary } from "@/lib/types";

const SEAT_OPTIONS = [8, 10, 12, 16];

export default function HomePage() {
  const { t } = useI18n();
  const { user } = useSession();
  const router = useRouter();
  const [cms, setCms] = useState<CmsConfig | null>(null);
  const [cmsError, setCmsError] = useState<string | null>(null);
  const [tabId, setTabId] = useState<string | null>(null);
  const [subId, setSubId] = useState<string | null>(null);
  const [rooms, setRooms] = useState<RoomSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    api<CmsConfig>("/api/cms/config")
      .then(setCms)
      .catch((err) => setCmsError(errorMessage(err)));
  }, []);

  const tabs = useMemo(() => cms?.HOME_TAB ?? [], [cms]);
  const roomTags = useMemo(() => cms?.ROOM_TAG ?? [], [cms]);
  const banners = cms?.BANNER ?? [];
  const events = cms?.EVENT ?? [];

  // Default to the first real tab once the CMS has loaded.
  const activeTab = tabs.find((x) => x.id === tabId) ?? tabs[0] ?? null;
  const subTabs = activeTab ? roomTags.filter((x) => x.parentId === activeTab.id) : [];
  const activeSub = subTabs.find((x) => x.id === subId) ?? null;

  const loadRooms = useCallback(() => {
    if (!activeTab) {
      setRooms([]);
      return;
    }
    const qs = activeSub
      ? `?categoryId=${encodeURIComponent(activeSub.id)}`
      : `?tabId=${encodeURIComponent(activeTab.id)}`;
    api<RoomSummary[]>(`/api/rooms${qs}`)
      .then((list) => {
        setRooms(list);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [activeTab, activeSub]);

  useEffect(() => {
    loadRooms();
    const timer = setInterval(loadRooms, 15000);
    return () => clearInterval(timer);
  }, [loadRooms]);

  return (
    <main className="min-h-dvh pb-6">
      <header className="sticky top-0 z-30 flex items-center justify-between bg-background/90 px-5 pb-3 pt-5 backdrop-blur">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent text-sm font-bold text-primary-foreground shadow-sm">
            L
          </span>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{t("welcomeBack")}</p>
            <h1 className="ink-gradient text-base font-bold">{user?.username}</h1>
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
              <p className="relative">{b.title}</p>
              {b.description && <p className="relative mt-1 text-xs opacity-90">{b.description}</p>}
            </div>
          ))}
        </section>
      )}

      {cmsError && <p className="px-5 pt-3 text-sm text-destructive">{cmsError}</p>}

      {events.length > 0 && (
        <section className="mt-4">
          <h2 className="px-5 text-sm font-semibold text-foreground">{t("events")}</h2>
          <div className="no-scrollbar mt-2 flex gap-3 overflow-x-auto px-5 pb-1">
            {events.map((ev: CmsRow) => {
              const link = typeof ev.metadata?.url === "string" ? (ev.metadata.url as string) : null;
              const Card = (
                <div className="press glass min-w-[220px] rounded-3xl p-4">
                  <p className="ink-gradient text-sm font-bold">{ev.title}</p>
                  {ev.description && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{ev.description}</p>}
                  {typeof ev.metadata?.dates === "string" && (
                    <p className="mt-3 text-[11px] font-medium text-accent">{ev.metadata.dates as string}</p>
                  )}
                </div>
              );
              return link ? (
                <a key={ev.id} href={link} target="_blank" rel="noopener noreferrer">{Card}</a>
              ) : (
                <div key={ev.id}>{Card}</div>
              );
            })}
          </div>
        </section>
      )}

      {/* Home tabs: real rows from the CMS */}
      <nav className="no-scrollbar mt-4 flex gap-2 overflow-x-auto px-5">
        {tabs.map((tab) => (
          <TabButton
            key={tab.id}
            active={activeTab?.id === tab.id}
            onClick={() => {
              setTabId(tab.id);
              setSubId(null);
            }}
            label={tab.title}
          />
        ))}
      </nav>

      {activeTab && (
        <section className="px-5 pt-4">
          <div className="glass rounded-3xl p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-card-foreground">{activeTab.title}</h2>
                {activeTab.description && (
                  <p className="mt-1 text-sm text-muted-foreground">{activeTab.description}</p>
                )}
              </div>
              <span className="shrink-0 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                {t("viewers")}: {(rooms ?? []).reduce((sum, r) => sum + r.viewerCount, 0)}
              </span>
            </div>

            {subTabs.length > 0 && (
              <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
                <SubTabButton active={!activeSub} onClick={() => setSubId(null)} label={t("all")} />
                {subTabs.map((sub) => (
                  <SubTabButton
                    key={sub.id}
                    active={activeSub?.id === sub.id}
                    onClick={() => setSubId(sub.id)}
                    label={sub.title}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <div className="mt-5 flex items-center justify-between px-5">
        <h2 className="text-base font-semibold text-foreground">
          {activeSub ? activeSub.title : t("liveRooms")}
        </h2>
        <button
          onClick={() => setCreating((v) => !v)}
          className="flex items-center gap-1 rounded-full bg-foreground px-3.5 py-1.5 text-sm font-medium text-background shadow-sm"
        >
          <Plus className="h-4 w-4" /> {t("create")}
        </button>
      </div>

      {creating && (
        <CreateRoomForm
          tags={roomTags}
          onCreated={(id) => router.push(`/room/${id}`)}
          onError={setError}
        />
      )}

      {error && <p className="px-5 pt-3 text-sm text-destructive">{error}</p>}

      <ul className="mt-3 grid gap-3 px-5">
        {rooms === null &&
          [0, 1, 2].map((i) => (
            <li key={i} className="flex animate-pulse gap-3 rounded-3xl border border-border bg-card p-3">
              <div className="h-20 w-24 shrink-0 rounded-2xl bg-secondary" />
              <div className="flex-1 space-y-2 py-1">
                <div className="h-3.5 w-2/3 rounded bg-secondary" />
                <div className="h-3 w-1/2 rounded bg-muted" />
                <div className="h-3 w-1/3 rounded bg-muted" />
              </div>
            </li>
          ))}
        {(rooms ?? []).map((r) => (
          <li key={r.id}>
            <RoomCard room={r} />
          </li>
        ))}
        {activeTab && rooms !== null && rooms.length === 0 && !error && (
          <li className="rounded-3xl border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
            {t("noRooms")}
          </li>
        )}
        {!activeTab && cms && (
          <li className="rounded-3xl border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
            {t("noRooms")}
          </li>
        )}
      </ul>
    </main>
  );
}

function RoomCard({ room }: { room: RoomSummary }) {
  const { t } = useI18n();
  const occupied = room.occupiedSeats?.length ?? 0;
  return (
    <Link
      href={`/room/${room.id}`}
      className="press glass flex gap-3 overflow-hidden rounded-3xl p-3"
    >
      <div className="relative flex h-20 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-secondary via-background to-muted">
        {room.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={room.coverUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <Mic className="h-6 w-6 text-primary" />
        )}
        <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded-full bg-foreground/80 px-1.5 py-0.5 text-[10px] font-medium text-background">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
          {room.viewerCount}
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-sm font-semibold text-card-foreground">{room.title}</p>
          {room.isLocked && <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
        </div>
        {room.announcement && <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{room.announcement}</p>}
        <p className="mt-auto truncate text-[11px] text-muted-foreground">
          {room.owner.username}
          {room.category ? ` · ${room.category.title}` : ""}
        </p>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Users className="h-3 w-3" />
            {occupied}/{room.seatCount} {t("seatLabel")}
          </span>
          <span className="font-mono">#{room.roomUid}</span>
        </div>
      </div>
    </Link>
  );
}

function SubTabButton({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition ${
        active ? "bg-accent text-accent-foreground" : "bg-background text-muted-foreground"
      }`}
    >
      {label}
    </button>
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
