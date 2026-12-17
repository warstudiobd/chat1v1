"use client";

import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useSession } from "@/components/session";
import type { InventoryEntry, StoreItem } from "@/lib/types";

export default function ShopPage() {
  const { refresh } = useSession();
  const [items, setItems] = useState<StoreItem[]>([]);
  const [bag, setBag] = useState<InventoryEntry[]>([]);
  const [tab, setTab] = useState<"shop" | "bag">("shop");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(() => {
    api<StoreItem[]>("/api/store/items").then(setItems).catch((err) => setMessage({ ok: false, text: errorMessage(err) }));
    api<InventoryEntry[]>("/api/store/bag").then(setBag).catch(() => undefined);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const buy = async (item: StoreItem) => {
    setMessage(null);
    try {
      await api("/api/store/buy", { body: { itemId: item.id } });
      setMessage({ ok: true, text: `Bought ${item.name}` });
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
      setMessage({ ok: true, text: `Equipped ${entry.item.name}` });
      load();
    } catch (err) {
      setMessage({ ok: false, text: errorMessage(err) });
    }
  };

  return (
    <main className="px-4 pt-6">
      <h1 className="text-lg font-bold text-foreground">Shop</h1>
      <div className="mt-4 grid grid-cols-2 rounded-xl bg-card p-1 text-sm">
        {(["shop", "bag"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`h-9 rounded-lg ${tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
          >
            {t === "shop" ? "Store" : "My bag"}
          </button>
        ))}
      </div>

      {message && (
        <p className={`mt-3 text-sm ${message.ok ? "text-accent" : "text-destructive"}`}>{message.text}</p>
      )}

      {tab === "shop" ? (
        <ul className="mt-4 grid gap-3">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 rounded-2xl bg-card p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-card-foreground">{item.name}</p>
                <p className="text-xs text-muted-foreground">
                  {item.itemType.replace("_", " ").toLowerCase()} · {item.durationDays} days
                </p>
              </div>
              <button onClick={() => buy(item)} className="rounded-full bg-primary px-4 py-1.5 text-sm text-primary-foreground">
                {item.priceCoins} coins
              </button>
            </li>
          ))}
          {items.length === 0 && <li className="py-10 text-center text-sm text-muted-foreground">No items yet.</li>}
        </ul>
      ) : (
        <ul className="mt-4 grid gap-3">
          {bag.map((entry) => (
            <li key={entry.id} className="flex items-center gap-3 rounded-2xl bg-card p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-card-foreground">{entry.item.name}</p>
                <p className="text-xs text-muted-foreground">
                  {entry.isEquipped ? "Equipped" : "Not equipped"}
                  {entry.expiresAt ? ` · until ${new Date(entry.expiresAt).toLocaleDateString()}` : ""}
                </p>
              </div>
              {!entry.isEquipped && (
                <button onClick={() => equip(entry)} className="rounded-full border border-border px-4 py-1.5 text-sm">
                  Equip
                </button>
              )}
            </li>
          ))}
          {bag.length === 0 && <li className="py-10 text-center text-sm text-muted-foreground">Your bag is empty.</li>}
        </ul>
      )}
    </main>
  );
}
