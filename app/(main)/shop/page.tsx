"use client";

import { useCallback, useEffect, useState } from "react";
import { Coins, Gem } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useSession } from "@/components/session";
import type { InventoryEntry, StoreItem } from "@/lib/types";
import { useI18n } from "@/components/i18n-provider";

type CoinPack = { id: string; usdCents: number; coins: number };

const ART = [
  "from-primary/70 via-accent/40 to-background",
  "from-accent/60 via-primary/30 to-background",
  "from-secondary via-primary/25 to-background",
  "from-primary/50 via-secondary to-accent/30",
];

export default function ShopPage() {
  const { t } = useI18n();
  const { user, refresh } = useSession();
  const [items, setItems] = useState<StoreItem[]>([]);
  const [bag, setBag] = useState<InventoryEntry[]>([]);
  const [packs, setPacks] = useState<CoinPack[]>([]);
  const [tab, setTab] = useState<"shop" | "bag">("shop");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [payingPack, setPayingPack] = useState<string | null>(null);

  const load = useCallback(() => {
    api<StoreItem[]>("/api/store/items").then(setItems).catch((err) => setMessage({ ok: false, text: errorMessage(err) }));
    api<InventoryEntry[]>("/api/store/bag").then(setBag).catch(() => undefined);
  }, []);

  useEffect(() => {
    load();
    api<CoinPack[]>("/api/payments/coin-packs").then(setPacks).catch(() => setPacks([]));
  }, [load]);

  const buy = async (item: StoreItem) => {
    setMessage(null);
    try {
      await api("/api/store/buy", { body: { itemId: item.id } });
      setMessage({ ok: true, text: t("bought", { name: item.name }) });
      refresh();
      load();
    } catch (err) {
      setMessage({ ok: false, text: errorMessage(err) });
    }
  };

  const equip = async (entry: InventoryEntry) => {
    setMessage(null);
    try {
      await api(`/api/store/bag/${entry.id}/equip`, { method: "POST" });
      setMessage({ ok: true, text: t("equippedName", { name: entry.item.name }) });
      load();
    } catch (err) {
      setMessage({ ok: false, text: errorMessage(err) });
    }
  };

  const recharge = async (pack: CoinPack) => {
    setMessage(null);
    setPayingPack(pack.id);
    try {
      const order = await api<{ orderId: string; checkoutUrl: string }>("/api/payments/orders", {
        body: { packId: pack.id },
      });
      window.location.href = order.checkoutUrl;
    } catch (err) {
      setMessage({ ok: false, text: errorMessage(err) });
      setPayingPack(null);
    }
  };

  return (
    <main className="min-h-dvh px-5 pb-6 pt-6">
      <header className="flex items-end justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{t("store")}</p>
          <h1 className="text-2xl font-semibold text-foreground">{t("shop")}</h1>
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium shadow-sm">
          <Coins className="h-4 w-4 text-accent" />
          {user?.coinBalance ?? 0}
        </div>
      </header>

      <div className="mt-5 grid grid-cols-2 gap-1 rounded-full border border-border bg-card p-1 text-sm">
        {(["shop", "bag"] as const).map((k) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`h-9 rounded-full font-medium transition ${
              tab === k ? "bg-foreground text-background shadow-sm" : "text-muted-foreground"
            }`}
          >
            {k === "shop" ? t("store") : t("myBag")}
          </button>
        ))}
      </div>

      {message && (
        <p className={`mt-3 rounded-2xl px-4 py-2 text-sm ${message.ok ? "bg-accent/15 text-foreground" : "bg-destructive/10 text-destructive"}`}>
          {message.text}
        </p>
      )}

      {tab === "shop" ? (
        <>
          {/* Recharge */}
          <section id="recharge" className="mt-6 scroll-mt-6">
            <h2 className="mb-3 text-sm font-semibold text-foreground">{t("coinPacks")}</h2>
            <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-1">
              {packs.map((p, i) => (
                <button
                  key={p.id}
                  disabled={payingPack !== null}
                  onClick={() => recharge(p)}
                  className={`relative min-w-[150px] overflow-hidden rounded-3xl border border-border bg-gradient-to-br ${ART[i % ART.length]} p-4 text-left shadow-sm transition active:scale-[0.97] disabled:opacity-60`}
                >
                  <span className="flex items-center gap-1.5 text-lg font-semibold text-foreground">
                    <Coins className="h-4 w-4 text-accent" />
                    {p.coins.toLocaleString()}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">{t("coins")}</span>
                  <span className="mt-4 inline-block rounded-full bg-foreground px-3 py-1 text-xs font-semibold text-background">
                    {payingPack === p.id ? "…" : `$${(p.usdCents / 100).toFixed(0)}`}
                  </span>
                </button>
              ))}
              {packs.length === 0 && <p className="py-6 text-sm text-muted-foreground">{t("noItems")}</p>}
            </div>
          </section>

          {/* Store items */}
          <section className="mt-6">
            <div className="grid grid-cols-2 gap-3">
              {items.map((item, i) => (
                <div key={item.id} className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
                  <div className={`flex aspect-[5/4] items-center justify-center bg-gradient-to-br ${ART[i % ART.length]}`}>
                    <Gem className="h-8 w-8 text-primary/70" />
                  </div>
                  <div className="p-3">
                    <p className="truncate text-sm font-semibold text-card-foreground">{item.name}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {item.itemType.replace("_", " ").toLowerCase()} · {t("days", { n: item.durationDays })}
                    </p>
                    <button
                      onClick={() => buy(item)}
                      className="mt-2.5 w-full rounded-full bg-primary py-1.5 text-xs font-semibold text-primary-foreground"
                    >
                      {item.priceCoins} {t("coins")}
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {items.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">{t("noItems")}</p>}
          </section>
        </>
      ) : (
        <ul className="mt-5 grid gap-3">
          {bag.map((entry) => (
            <li key={entry.id} className="flex items-center gap-3 rounded-3xl border border-border bg-card p-4 shadow-sm">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/40 to-accent/30">
                <Gem className="h-5 w-5 text-foreground" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-card-foreground">{entry.item.name}</p>
                <p className="text-xs text-muted-foreground">
                  {entry.isEquipped ? t("equipped") : t("notEquipped")}
                  {entry.expiresAt ? ` · ${t("until", { date: new Date(entry.expiresAt).toLocaleDateString() })}` : ""}
                </p>
              </div>
              {!entry.isEquipped && (
                <button onClick={() => equip(entry)} className="rounded-full border border-border px-4 py-1.5 text-sm">
                  {t("equip")}
                </button>
              )}
            </li>
          ))}
          {bag.length === 0 && <li className="py-10 text-center text-sm text-muted-foreground">{t("bagEmpty")}</li>}
        </ul>
      )}
    </main>
  );
}
