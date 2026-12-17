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
    <main className="flex min-h-dvh flex-col pb-4">
      <header className="flex items-center gap-3 px-4 pt-5">
        <button onClick={leave} aria-label={t("back")} className="rounded-full bg-card p-2">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-semibold text-foreground">{room.title}</h1>
          <p className="truncate text-xs text-muted-foreground">
            {t("host")}: {room.owner.username} · {connected ? t("live") : t("connecting")}
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-full bg-card px-3 py-1 text-xs text-muted-foreground">
          <Users className="h-3.5 w-3.5" /> {viewers || room.viewerCount}
        </div>
      </header>

      {room.announcement && (
        <p className="mx-4 mt-3 rounded-xl bg-card p-3 text-xs text-muted-foreground">{room.announcement}</p>
      )}

      {error && <p className="mx-4 mt-3 text-sm text-destructive">{error}</p>}

      <section className="mt-4 grid grid-cols-4 gap-3 px-4">
        {room.seats.map((seat) => {
          const isMine = seat.userId === user?.id;
          return (
            <button
              key={seat.seatIndex}
              onClick={() => setSelected(seat)}
              className="flex flex-col items-center gap-1"
            >
              <div
                className={`relative flex h-14 w-14 items-center justify-center rounded-full border-2 text-sm font-semibold ${
                  isMine ? "border-primary" : seat.userId ? "border-accent" : "border-dashed border-border"
                } bg-card`}
              >
                {seat.user ? seat.user.username.slice(0, 2).toUpperCase() : seat.seatIndex + 1}
                {seat.isLocked && (
                  <Lock className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-background p-0.5" />
                )}
              </div>
              <span className="w-full truncate text-center text-[11px] text-muted-foreground">
                {seat.user ? seat.user.username : seat.isLocked ? t("seatLocked") : t("seatEmpty")}
              </span>
            </button>
          );
        })}
      </section>

      <section className="mt-4 flex flex-1 flex-col gap-2 px-4">
        <div className="flex-1 space-y-2 overflow-y-auto rounded-2xl bg-card p-3" style={{ maxHeight: "40vh" }}>
          {messages.length === 0 && <p className="text-center text-xs text-muted-foreground">{t("noMessages")}</p>}
          {messages.map((m) => (
            <p key={m.id} className="text-sm">
              <span className="font-medium text-primary">{nameOf(m.userId)}: </span>
              <span className="text-card-foreground">{m.text}</span>
            </p>
          ))}
        </div>
        <ChatInput onSend={sendChat} disabled={!connected} />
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

      <footer className="mt-4 flex items-center gap-3 px-4">
        {mySeat ? (
          <button onClick={leaveSeat} className="h-11 flex-1 rounded-xl border border-border text-sm">
            {t("leaveSeat")}
          </button>
        ) : (
          <p className="flex-1 text-xs text-muted-foreground">{t("takeSeatHint")}</p>
        )}
        <button
          onClick={() => setShowGifts(true)}
          className="flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm text-primary-foreground"
        >
          <GiftIcon className="h-4 w-4" /> {t("gift")}
        </button>
      </footer>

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
        className="h-11 flex-1 rounded-xl border border-border bg-card px-4"
      />
      <button disabled={disabled || !text.trim()} aria-label={t("send")} className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground disabled:opacity-50">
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50" onClick={onClose}>
      <div className="grid w-full max-w-md gap-2 rounded-t-2xl bg-card p-4" onClick={(e) => e.stopPropagation()}>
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50" onClick={onClose}>
      <div className="grid w-full max-w-md gap-3 rounded-t-2xl bg-card p-4" onClick={(e) => e.stopPropagation()}>
        <p className="text-sm font-semibold text-card-foreground">{t("sendAGift")}</p>
        {loadError && <p className="text-sm text-destructive">{loadError}</p>}
        {seats.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("needSomeoneOnSeat")}</p>
        ) : (
          <select
            value={receiverId ?? ""}
            onChange={(e) => setReceiverId(e.target.value)}
            className="h-11 rounded-xl border border-border bg-background px-3"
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
          className="h-11 rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-50"
        >
          {busy ? t("sending") : t("send")}
        </button>
      </div>
    </div>
  );
}
