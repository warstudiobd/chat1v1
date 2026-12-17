"use client";

import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { API_URL, getDeviceId, getToken } from "@/lib/api";
import type { ChatMessage, Seat } from "@/lib/types";

type GiftEvent = {
  giftName: string;
  senderId: string;
  receiverId: string;
  quantity: number;
  isLucky: boolean;
};

export type AnimationEvent = {
  kind: "GIFT" | "ENTRY";
  roomId: string;
  url: string | null;
  animationType: string | null;
  giftName?: string;
  username?: string;
  senderId?: string;
  receiverId?: string;
  combo?: number;
};

type Options = {
  roomId: string;
  onSeats?: (seats: Seat[]) => void;
  onGift?: (gift: GiftEvent) => void;
  onAnimation?: (event: AnimationEvent) => void;
};

/**
 * Joins a room over Socket.io (namespace /rooms) and exposes chat, viewer count, and send helpers.
 * Socket.io needs a long-running server, so NEXT_PUBLIC_API_URL must point at the NestJS host.
 * Without it the socket connects to this origin, which cannot serve Socket.io on Vercel.
 */
export function useRoomSocket({ roomId, onSeats, onGift, onAnimation }: Options) {
  const [connected, setConnected] = useState(false);
  const [viewers, setViewers] = useState(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const socketRef = useRef<Socket | null>(null);

  // Keep the latest callbacks without reconnecting when they change.
  const seatsCb = useRef(onSeats);
  const giftCb = useRef(onGift);
  const animCb = useRef(onAnimation);
  seatsCb.current = onSeats;
  giftCb.current = onGift;
  animCb.current = onAnimation;

  useEffect(() => {
    const base = API_URL || window.location.origin;
    const socket = io(`${base}/rooms`, {
      auth: { token: getToken(), deviceId: getDeviceId() },
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      socket.emit("room:join", { roomId });
    });
    socket.on("disconnect", () => setConnected(false));
    socket.on("room:viewers", (p: { roomId: string; count: number }) => {
      if (p.roomId === roomId) setViewers(p.count);
    });
    socket.on("room:chat", (p: { roomId: string; userId: string; text: string; at: number }) => {
      if (p.roomId !== roomId) return;
      setMessages((prev) =>
        [...prev, { id: `${p.at}-${p.userId}-${prev.length}`, userId: p.userId, text: p.text, at: p.at }].slice(-200),
      );
    });
    socket.on("seat:update", (p: { roomId: string; seats: Seat[] }) => {
      if (p.roomId === roomId) seatsCb.current?.(p.seats);
    });
    socket.on("gift:sent", (p: GiftEvent) => giftCb.current?.(p));
    socket.on("room:play_animation", (p: AnimationEvent) => {
      if (p.roomId === roomId) animCb.current?.(p);
    });

    return () => {
      socket.emit("room:leave", { roomId });
      socket.disconnect();
      socketRef.current = null;
    };
  }, [roomId]);

  const sendChat = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !socketRef.current) return;
    socketRef.current.emit("room:chat", { roomId, text: trimmed });
  };

  return { connected, viewers, messages, sendChat };
}
