"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Gift as GiftIcon, Lock, Send, Users } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useSession } from "@/components/session";
import { ReportDialog } from "@/components/report-dialog";
import { useRoomSocket } from "@/lib/room-socket";
import { jobFromEvent } from "@/lib/animation";
import { useAnimationQueue } from "@/lib/animation-queue";
import { UnifiedAnimationStage } from "@/components/animations/unified-animation-stage";
import type { Gift, RoomDetail, Seat } from "@/lib/types";
import { useI18n } from "@/components/i18n-provider";

type Notice = { id: number; text: string };

export default function RoomPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, refresh } = useSession();

  const [room, setRoom] = useState<RoomDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Seat | null>(null);
  const [reportTarget, setReportTarget] = useState<Seat["user"] | null>(null);
  const [showGifts, setShowGifts] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [notices, setNotices] = useState<Notice[]>([]);
  const { t } = useI18n();

  const loadRoom = useCallback(() => {
    api<RoomDetail>(`/api/rooms/${id}`)
      .then(setRoom)
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  useEffect(() => {
    loadRoom();
  }, [loadRoom]);

  const notify = (text: string) => {
    const nid = Date.now() + Math.random();
    setNotices((prev) => [...prev, { id: nid, text }].slice(-3));
    setTimeout(() => setNotices((prev) => prev.filter((n) => n.id !== nid)), 3500);
  };

  const anim = useAnimationQueue();
  const animDone = useCallback(() => anim.done(), [anim.done]);

  const { connected, viewers, messages, sendChat } = useRoomSocket({
    roomId: id,
    onAnimation: (e) => {
      const label = e.kind === "GIFT" ? e.giftName ?? t("gift") : t("joined", { name: e.username ?? t("someone") });
      const job = jobFromEvent({ url: e.url, animationType: e.animationType, label });
      if (job) anim.enqueue(job);
    },
    // Seat events omit user details, so reload the full room instead.
    onSeats: () => loadRoom(),
    onGift: (g) => {
      const from = room?.seats.find((s) => s.userId === g.senderId)?.user?.username ?? t("someone");
      const to = room?.seats.find((s) => s.userId === g.receiverId)?.user?.username ?? t("guest");
      notify(t("giftSent", { qty: g.quantity, gift: g.giftName, to: `${from}` }) + (g.isLucky ? ` ${t("luckyGift")}` : ""));
    },
  });

  const mySeat = room?.seats.find((s) => s.userId && s.userId === user?.id) ?? null;
  const isOwner = !!room && !!user && room.owner.id === user.id;
  const nameOf = (userId: string) =>
    room?.seats.find((s) => s.userId === userId)?.user?.username ??
    (room?.owner.id === userId ? room.owner.username : `${t("guest")} ${userId.slice(0, 4)}`);

  const takeSeat = async (index: number) => {
    setError(null);
    try {
      await api(`/api/rooms/${id}/seats/take`, { body: { seatIndex: index } });
      setSelected(null);
      loadRoom();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const leaveSeat = async () => {
    setError(null);
    try {
      await api(`/api/rooms/${id}/seats/leave`, { method: "POST" });
      setSelected(null);
      loadRoom();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const toggleLock = async (seat: Seat) => {
    setError(null);
    try {
      await api(`/api/rooms/${id}/seats/${seat.seatIndex}`, { body: { isLocked: !seat.isLocked } });
      loadRoom();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const leave = () => router.push("/home");

  if (!room) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-6 text-center text-sm text-muted-foreground">
        {error ?? t("loading")}
      </div>
    );
  }

  return (
    <main className="relative flex min-h-dvh flex-col bg-gradient-to-b from-card via-background to-background pb-28">
      <header className="flex items-center gap-3 px-4 pt-5">
        <button onClick={leave} aria-label={t("back")} className="flex h-10 w-10 items-center justify-center rounded-2xl border border-border bg-card/90 shadow-sm backdrop-blur">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-semibold text-foreground">{room.title}</h1>
          <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
            <span className={`inline-block h-2 w-2 rounded-full ${connected ? "bg-primary" : "bg-muted-foreground"}`} />
            {connected ? t("live") : t("connecting")} · {t("host")}: {room.owner.username}
          </p>
        </div>
        <button
          onClick={() => setShowMembers(true)}
          className="flex items-center gap-1.5 rounded-full border border-border bg-card/90 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur"
        >
          <Users className="h-3.5 w-3.5" /> {viewers || room.viewerCount}
        </button>
      </header>

      {room.announcement && (
        <p className="mx-4 mt-3 rounded-3xl border border-border bg-card p-3.5 text-xs leading-relaxed text-muted-foreground shadow-sm">
          {room.announcement}
        </p>
      )}

      {error && <p className="mx-4 mt-3 text-sm text-destructive">{error}</p>}

      <section className="mt-5 grid grid-cols-4 gap-x-2 gap-y-5 px-4">
        {room.seats.map((seat) => {
          const isMine = seat.userId === user?.id;
          const occupied = !!seat.userId;
          return (
            <button
              key={seat.seatIndex}
              onClick={() => setSelected(seat)}
              className="flex min-w-0 flex-col items-center gap-1.5"
            >
              <div
                className={`relative flex h-16 w-16 items-center justify-center rounded-full p-[3px] ${
                  occupied ? "bg-gradient-to-br from-primary to-accent" : "border border-dashed border-border"
                } ${isMine ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""}`}
              >
                <div className="flex h-full w-full items-center justify-center rounded-full bg-card text-sm font-semibold text-card-foreground">
                  {seat.user ? seat.user.username.slice(0, 2).toUpperCase() : seat.isLocked ? <Lock className="h-4 w-4 text-muted-foreground" /> : seat.seatIndex + 1}
                </div>
              </div>
              <span className="w-full truncate text-center text-[11px] text-muted-foreground">
                {seat.user ? seat.user.username : seat.isLocked ? t("seatLocked") : t("seatEmpty")}
              </span>
            </button>
          );
        })}
      </section>

      <section className="mt-6 flex flex-1 flex-col px-4">
        <div className="flex-1 space-y-2 overflow-y-auto rounded-3xl border border-border bg-card/80 p-3 shadow-sm backdrop-blur" style={{ maxHeight: "38vh" }}>
          {messages.length === 0 && <p className="py-6 text-center text-xs text-muted-foreground">{t("noMessages")}</p>}
          {messages.map((m) => (
            <p key={m.id} className="rounded-2xl bg-background px-3 py-2 text-sm">
              <span className="font-medium text-primary">{nameOf(m.userId)} </span>
              <span className="text-card-foreground">{m.text}</span>
            </p>
          ))}
        </div>
      </section>

      <UnifiedAnimationStage job={anim.current} onDone={animDone} />

      {notices.length > 0 && (
        <div className="pointer-events-none fixed inset-x-0 top-24 z-40 flex flex-col items-center gap-2 px-4">
          {notices.map((n) => (
            <div key={n.id} className="rounded-full bg-primary/90 px-4 py-1.5 text-xs text-primary-foreground">
              {n.text}
            </div>
          ))}
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-3 z-30 mx-auto flex w-[calc(100%-1.5rem)] max-w-md items-center gap-2 rounded-full border border-border bg-card/95 px-2.5 py-2 shadow-xl backdrop-blur">
        <div className="min-w-0 flex-1">
          <ChatInput onSend={sendChat} disabled={!connected} />
        </div>
        <button
          onClick={() => setShowGifts(true)}
          aria-label={t("gift")}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-primary-foreground"
        >
          <GiftIcon className="h-5 w-5" />
        </button>
        {mySeat ? (
          <button onClick={leaveSeat} className="h-11 shrink-0 rounded-full border border-border px-4 text-sm text-foreground">
            {t("leaveSeat")}
          </button>
        ) : (
          <p className="hidden shrink-0 text-xs text-muted-foreground sm:block">{t("takeSeatHint")}</p>
        )}
      </nav>

      {showMembers && (
        <MembersSheet
          seats={room.seats.filter((s) => s.userId)}
          ownerName={room.owner.username}
          onClose={() => setShowMembers(false)}
        />
      )}

      {selected && (
        <SeatSheet
          seat={selected}
          isMine={selected.userId === user?.id}
          canManage={isOwner}
          hasSeat={!!mySeat}
          onClose={() => setSelected(null)}
          onTake={() => takeSeat(selected.seatIndex)}
          onLeave={leaveSeat}
          onToggleLock={() => toggleLock(selected)}
          onGift={() => {
            setSelected(null);
            setShowGifts(true);
          }}
          onReport={() => {
            setReportTarget(selected.user);
            setSelected(null);
          }}
        />
      )}

      {showGifts && (
        <GiftSheet
          roomId={id}
          seats={room.seats.filter((s) => s.userId && s.userId !== user?.id)}
          onClose={() => setShowGifts(false)}
          onSent={refresh}
          onError={setError}
        />
      )}

      {reportTarget && (
        <ReportDialog
          targetUserId={reportTarget.id}
          targetName={reportTarget.username}
          roomId={id}
          onClose={() => setReportTarget(null)}
        />
      )}
    </main>
  );
}

function MembersSheet({
  seats,
  ownerName,
  onClose,
}: {
  seats: Seat[];
  ownerName: string;
  onClose: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/30 backdrop-blur-[2px]" onClick={onClose}>
      <div className="grid max-h-[70vh] w-full max-w-md gap-3 overflow-y-auto rounded-t-[32px] border-t border-border bg-card p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <p className="text-sm font-semibold text-card-foreground">{t("viewers")}</p>
        <p className="text-xs text-muted-foreground">{t("host")}: {ownerName}</p>
        {seats.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("seatEmpty")}</p>
        ) : (
          <ul className="grid gap-2">
            {seats.map((s) => (
              <li key={s.seatIndex} className="flex items-center gap-3 rounded-2xl bg-background px-3 py-2 text-sm text-foreground">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-xs font-semibold text-primary-foreground">
                  {(s.user?.username ?? "?").slice(0, 2).toUpperCase()}
                </span>
                <span className="truncate">{s.user?.username}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function ChatInput({ onSend, disabled }: { onSend: (t: string) => void; disabled: boolean }) {
  const [text, setText] = useState("");
  const { t } = useI18n();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSend(text);
        setText("");
      }}
      className="flex gap-2"
    >
      <input
        value={text}
        maxLength={300}
        onChange={(e) => setText(e.target.value)}
        placeholder={t("sayHello")}
        className="h-11 flex-1 rounded-full border border-border bg-background px-4"
      />
      <button disabled={disabled || !text.trim()} aria-label={t("send")} className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm disabled:opacity-50">
        <Send className="h-4 w-4" />
      </button>
    </form>
  );
}

function SeatSheet({
  seat,
  isMine,
  canManage,
  hasSeat,
  onClose,
  onTake,
  onLeave,
  onToggleLock,
  onGift,
  onReport,
}: {
  seat: Seat;
  isMine: boolean;
  canManage: boolean;
  hasSeat: boolean;
  onClose: () => void;
  onTake: () => void;
  onLeave: () => void;
  onToggleLock: () => void;
  onGift: () => void;
  onReport: () => void;
}) {
  const { t } = useI18n();
  const btn = "h-11 w-full rounded-xl border border-border text-sm";
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/30 backdrop-blur-[2px]" onClick={onClose}>
      <div className="grid w-full max-w-md gap-2 rounded-t-[32px] border-t border-border bg-card p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <p className="text-sm font-semibold text-card-foreground">
          {t("seatLabel", { n: seat.seatIndex + 1 })}
          {seat.user ? `: ${seat.user.username}` : seat.isLocked ? ` ${t("locked")}` : ` (${t("seatEmpty").toLowerCase()})`}
        </p>
        {!seat.userId && !seat.isLocked && !hasSeat && <button className={btn} onClick={onTake}>{t("takeSeat")}</button>}
        {isMine && <button className={btn} onClick={onLeave}>{t("leaveSeat")}</button>}
        {seat.userId && !isMine && <button className={btn} onClick={onGift}>{t("sendGift")}</button>}
        {seat.userId && !isMine && (
          <button className={`${btn} text-destructive`} onClick={onReport}>
            {t("reportUser")}
          </button>
        )}
        {canManage && <button className={btn} onClick={onToggleLock}>{seat.isLocked ? t("unlockSeat") : t("lockSeat")}</button>}
        <button className={btn} onClick={onClose}>{t("cancel")}</button>
      </div>
    </div>
  );
}

const QUANTITIES = [1, 10, 66, 99];

function GiftSheet({
  roomId,
  seats,
  onClose,
  onSent,
  onError,
}: {
  roomId: string;
  seats: Seat[];
  onClose: () => void;
  onSent: () => void;
  onError: (msg: string) => void;
}) {
  const [gifts, setGifts] = useState<Gift[]>([]);
  const { t } = useI18n();
  const [giftId, setGiftId] = useState<string | null>(null);
  const [receiverId, setReceiverId] = useState<string | null>(seats[0]?.userId ?? null);
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    api<Gift[]>("/api/gifts")
      .then((list) => {
        setGifts(list);
        setGiftId(list[0]?.id ?? null);
      })
      .catch((err) => setLoadError(errorMessage(err)));
  }, []);

  const send = async () => {
    if (!giftId || !receiverId) return;
    setBusy(true);
    try {
      await api("/api/gifts/send", { body: { giftId, receiverId, roomId, quantity } });
      onClose();
      onSent();
    } catch (err) {
      onError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/30 backdrop-blur-[2px]" onClick={onClose}>
      <div className="grid w-full max-w-md gap-3 rounded-t-[32px] border-t border-border bg-card p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <p className="text-sm font-semibold text-card-foreground">{t("sendAGift")}</p>
        {loadError && <p className="text-sm text-destructive">{loadError}</p>}
        {seats.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("needSomeoneOnSeat")}</p>
        ) : (
          <select
            value={receiverId ?? ""}
            onChange={(e) => setReceiverId(e.target.value)}
            className="h-11 rounded-2xl border border-border bg-background px-3"
          >
            {seats.map((s) => (
              <option key={s.seatIndex} value={s.userId ?? ""}>
                {s.user?.username ?? t("seatLabel", { n: s.seatIndex + 1 })}
              </option>
            ))}
          </select>
        )}
        <div className="grid max-h-56 grid-cols-3 gap-2 overflow-y-auto">
          {gifts.map((g) => (
            <button
              key={g.id}
              onClick={() => setGiftId(g.id)}
              className={`rounded-xl p-3 text-left text-xs ${giftId === g.id ? "bg-primary text-primary-foreground" : "bg-background text-foreground"}`}
            >
              <span className="block truncate font-medium">{g.name}</span>
              <span className="opacity-70">{g.coinCost} coins</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {QUANTITIES.map((q) => (
            <button
              key={q}
              onClick={() => setQuantity(q)}
              className={`h-9 flex-1 rounded-lg text-sm ${quantity === q ? "bg-primary text-primary-foreground" : "border border-border"}`}
            >
              ×{q}
            </button>
          ))}
        </div>
        <button
          onClick={send}
          disabled={busy || !giftId || !receiverId || seats.length === 0}
          className="h-12 rounded-2xl bg-primary font-semibold text-primary-foreground shadow-md disabled:opacity-50"
        >
          {busy ? t("sending") : t("send")}
        </button>
      </div>
    </div>
  );
}
