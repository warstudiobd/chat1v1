"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi, errorMessage, uploadAnimation } from "@/lib/admin-api";
import type { AnimationType, Gift, StoreItem, StoreItemType } from "@/lib/types";
import { AnimationPreview } from "@/components/animation-preview";

type Tab = "gifts" | "items";

const ITEM_TYPES: StoreItemType[] = ["FRAME", "ENTRY_EFFECT", "MIC_WAVE", "BUBBLE", "ROOM_THEME", "VIP", "SVIP"];

type GiftForm = {
  name: string;
  coinCost: number;
  diamondValue: number;
  iconUrl: string;
  animationUrl: string;
  animationType: AnimationType;
  isLucky: boolean;
  comboEnabled: boolean;
  isActive: boolean;
};

type ItemForm = {
  name: string;
  itemType: StoreItemType;
  priceCoins: number;
  durationDays: number;
  tier: string;
  previewUrl: string;
  animationUrl: string;
  animationType: AnimationType;
  isActive: boolean;
};

const emptyGift: GiftForm = {
  name: "",
  coinCost: 100,
  diamondValue: 100,
  iconUrl: "",
  animationUrl: "",
  animationType: "AUTO",
  isLucky: false,
  comboEnabled: true,
  isActive: true,
};

const emptyItem: ItemForm = {
  name: "",
  itemType: "ENTRY_EFFECT",
  priceCoins: 1000,
  durationDays: 30,
  tier: "",
  previewUrl: "",
  animationUrl: "",
  animationType: "AUTO",
  isActive: true,
};

export default function CatalogPage() {
  const [tab, setTab] = useState<Tab>("gifts");
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [items, setItems] = useState<StoreItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    if (tab === "gifts") {
      adminApi<Gift[]>("/api/admin/catalog/gifts?includeInactive=true").then(setGifts).catch((e) => setError(errorMessage(e)));
    } else {
      adminApi<StoreItem[]>("/api/admin/catalog/store-items?includeInactive=true").then(setItems).catch((e) => setError(errorMessage(e)));
    }
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <div className="row" style={{ marginBottom: 16 }}>
        <h1 style={{ margin: 0 }}>Catalog</h1>
        <div className="spacer" />
        <button className="tab" onClick={() => setTab("gifts")} data-active={tab === "gifts"} style={tabStyle(tab === "gifts")}>Gifts</button>
        <button className="tab" onClick={() => setTab("items")} style={tabStyle(tab === "items")}>Store items</button>
      </div>

      {error && <p className="error">{error}</p>}
      {notice && <p className="ok-text">{notice}</p>}

      {tab === "gifts" ? (
        <GiftTable gifts={gifts} onSaved={(m) => { setNotice(m); load(); }} onError={setError} />
      ) : (
        <ItemTable items={items} onSaved={(m) => { setNotice(m); load(); }} onError={setError} />
      )}
    </div>
  );
}

function tabStyle(active: boolean): React.CSSProperties {
  return {
    background: "transparent",
    border: "none",
    borderBottom: `2px solid ${active ? "var(--primary)" : "transparent"}`,
    borderRadius: 0,
    color: active ? "var(--text)" : "var(--muted)",
    padding: "8px 6px",
  };
}

function GiftTable({ gifts, onSaved, onError }: { gifts: Gift[]; onSaved: (m: string) => void; onError: (m: string) => void }) {
  const [editing, setEditing] = useState<{ row: Gift | null } | null>(null);
  return (
    <div className="card">
      <div className="row" style={{ marginBottom: 12 }}>
        <span className="muted">{gifts.length} gifts</span>
        <div className="spacer" />
        <button className="primary" onClick={() => setEditing({ row: null })}>New gift</button>
      </div>
      <table>
        <thead>
          <tr><th>Name</th><th>Coins</th><th>Diamonds</th><th>Animation</th><th>Status</th><th /></tr>
        </thead>
        <tbody>
          {gifts.map((g) => (
            <tr key={g.id}>
              <td>{g.name}{g.isLucky && <span className="badge" style={{ marginLeft: 6 }}>lucky</span>}</td>
              <td>{g.coinCost}</td>
              <td>{g.diamondValue}</td>
              <td className="muted">{g.animationUrl ? `${g.animationType} · ${g.animationUrl.split("/").pop()}` : "None"}</td>
              <td><span className={`badge ${g.isActive ? "ok" : "off"}`}>{g.isActive ? "active" : "hidden"}</span></td>
              <td><button onClick={() => setEditing({ row: g })}>Edit</button></td>
            </tr>
          ))}
          {gifts.length === 0 && <tr><td colSpan={6} className="muted">No gifts yet.</td></tr>}
        </tbody>
      </table>
      {editing && (
        <GiftModal
          row={editing.row}
          onClose={() => setEditing(null)}
          onSaved={(m) => { setEditing(null); onSaved(m); }}
          onError={onError}
        />
      )}
    </div>
  );
}

function GiftModal({ row, onClose, onSaved, onError }: { row: Gift | null; onClose: () => void; onSaved: (m: string) => void; onError: (m: string) => void }) {
  const [form, setForm] = useState<GiftForm>(
    row
      ? {
          name: row.name,
          coinCost: row.coinCost,
          diamondValue: row.diamondValue,
          iconUrl: row.iconUrl ?? "",
          animationUrl: row.animationUrl ?? "",
          animationType: row.animationType,
          isLucky: row.isLucky,
          comboEnabled: row.comboEnabled,
          isActive: row.isActive,
        }
      : emptyGift,
  );
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setLocalError(null);
    const body = {
      ...form,
      iconUrl: form.iconUrl || null,
      animationUrl: form.animationUrl || null,
    };
    try {
      if (row) await adminApi(`/api/admin/catalog/gifts/${row.id}`, { method: "PATCH", body });
      else await adminApi("/api/admin/catalog/gifts", { body });
      onSaved(row ? "Gift updated" : "Gift created");
    } catch (e) {
      setLocalError(errorMessage(e));
      onError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={row ? `Edit ${row.name}` : "New gift"} onClose={onClose}>
      <div className="grid2">
        <label>Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label>Coin cost<input type="number" min={0} value={form.coinCost} onChange={(e) => setForm({ ...form, coinCost: Number(e.target.value) })} /></label>
        <label>Diamond value<input type="number" min={0} value={form.diamondValue} onChange={(e) => setForm({ ...form, diamondValue: Number(e.target.value) })} /></label>
        <label>Icon URL (optional)<input value={form.iconUrl} onChange={(e) => setForm({ ...form, iconUrl: e.target.value })} /></label>
      </div>
      <AnimationFields
        animationUrl={form.animationUrl}
        animationType={form.animationType}
        onChange={(url, type) => setForm({ ...form, animationUrl: url, animationType: type })}
        onImage={(url) => setForm({ ...form, iconUrl: url })}
        onError={setLocalError}
      />
      <div className="row">
        <label className="row" style={{ color: "var(--text)" }}><input style={{ width: "auto" }} type="checkbox" checked={form.isLucky} onChange={(e) => setForm({ ...form, isLucky: e.target.checked })} /> Lucky</label>
        <label className="row" style={{ color: "var(--text)" }}><input style={{ width: "auto" }} type="checkbox" checked={form.comboEnabled} onChange={(e) => setForm({ ...form, comboEnabled: e.target.checked })} /> Combos</label>
        <label className="row" style={{ color: "var(--text)" }}><input style={{ width: "auto" }} type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active</label>
      </div>
      {localError && <p className="error">{localError}</p>}
      <div className="row">
        <div className="spacer" />
        <button onClick={onClose}>Cancel</button>
        <button className="primary" disabled={busy || !form.name} onClick={save}>{busy ? "Saving..." : "Save"}</button>
      </div>
    </Modal>
  );
}

function ItemTable({ items, onSaved, onError }: { items: StoreItem[]; onSaved: (m: string) => void; onError: (m: string) => void }) {
  const [editing, setEditing] = useState<{ row: StoreItem | null } | null>(null);
  return (
    <div className="card">
      <div className="row" style={{ marginBottom: 12 }}>
        <span className="muted">{items.length} items</span>
        <div className="spacer" />
        <button className="primary" onClick={() => setEditing({ row: null })}>New item</button>
      </div>
      <table>
        <thead>
          <tr><th>Name</th><th>Type</th><th>Price</th><th>Days</th><th>Animation</th><th>Status</th><th /></tr>
        </thead>
        <tbody>
          {items.map((it) => (
            <tr key={it.id}>
              <td>{it.name}{it.tier ? <span className="badge" style={{ marginLeft: 6 }}>tier {it.tier}</span> : null}</td>
              <td className="muted">{it.itemType}</td>
              <td>{it.priceCoins}</td>
              <td>{it.durationDays}</td>
              <td className="muted">{it.animationUrl ? `${it.animationType} · ${it.animationUrl.split("/").pop()}` : "None"}</td>
              <td><span className={`badge ${it.isActive ? "ok" : "off"}`}>{it.isActive ? "active" : "hidden"}</span></td>
              <td><button onClick={() => setEditing({ row: it })}>Edit</button></td>
            </tr>
          ))}
          {items.length === 0 && <tr><td colSpan={7} className="muted">No items yet.</td></tr>}
        </tbody>
      </table>
      {editing && (
        <ItemModal
          row={editing.row}
          onClose={() => setEditing(null)}
          onSaved={(m) => { setEditing(null); onSaved(m); }}
          onError={onError}
        />
      )}
    </div>
  );
}

function ItemModal({ row, onClose, onSaved, onError }: { row: StoreItem | null; onClose: () => void; onSaved: (m: string) => void; onError: (m: string) => void }) {
  const [form, setForm] = useState<ItemForm>(
    row
      ? {
          name: row.name,
          itemType: row.itemType,
          priceCoins: row.priceCoins,
          durationDays: row.durationDays,
          tier: row.tier ? String(row.tier) : "",
          previewUrl: row.previewUrl ?? "",
          animationUrl: row.animationUrl ?? "",
          animationType: row.animationType,
          isActive: row.isActive,
        }
      : emptyItem,
  );
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setLocalError(null);
    const body = {
      name: form.name,
      itemType: form.itemType,
      priceCoins: form.priceCoins,
      durationDays: form.durationDays,
      tier: form.tier ? Number(form.tier) : null,
      previewUrl: form.previewUrl || null,
      animationUrl: form.animationUrl || null,
      animationType: form.animationType,
      isActive: form.isActive,
    };
    try {
      if (row) await adminApi(`/api/admin/catalog/store-items/${row.id}`, { method: "PATCH", body });
      else await adminApi("/api/admin/catalog/store-items", { body });
      onSaved(row ? "Item updated" : "Item created");
    } catch (e) {
      setLocalError(errorMessage(e));
      onError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={row ? `Edit ${row.name}` : "New store item"} onClose={onClose}>
      <div className="grid2">
        <label>Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label>Type
          <select value={form.itemType} onChange={(e) => setForm({ ...form, itemType: e.target.value as StoreItemType })}>
            {ITEM_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label>Price (coins)<input type="number" min={0} value={form.priceCoins} onChange={(e) => setForm({ ...form, priceCoins: Number(e.target.value) })} /></label>
        <label>Duration (days)<input type="number" min={1} value={form.durationDays} onChange={(e) => setForm({ ...form, durationDays: Number(e.target.value) })} /></label>
        <label>Tier (VIP/SVIP only)<input type="number" min={1} value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })} /></label>
      </div>
      <AnimationFields
        animationUrl={form.animationUrl}
        animationType={form.animationType}
        onChange={(url, type) => setForm({ ...form, animationUrl: url, animationType: type })}
        onImage={(url) => setForm({ ...form, previewUrl: url })}
        onError={setLocalError}
      />
      <label className="row" style={{ color: "var(--text)" }}><input style={{ width: "auto" }} type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active</label>
      {localError && <p className="error">{localError}</p>}
      <div className="row">
        <div className="spacer" />
        <button onClick={onClose}>Cancel</button>
        <button className="primary" disabled={busy || !form.name} onClick={save}>{busy ? "Saving..." : "Save"}</button>
      </div>
    </Modal>
  );
}

/** Upload or paste a URL, then preview it before saving. Images go to the icon/preview field. */
function AnimationFields({
  animationUrl,
  animationType,
  onChange,
  onImage,
  onError,
}: {
  animationUrl: string;
  animationType: AnimationType;
  onChange: (url: string, type: AnimationType) => void;
  onImage: (url: string) => void;
  onError: (msg: string | null) => void;
}) {
  const [uploading, setUploading] = useState(false);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    onError(null);
    try {
      const res = await uploadAnimation(file);
      if (res.detectedType === "IMAGE") onImage(res.url);
      else onChange(res.url, res.detectedType);
    } catch (e) {
      onError(errorMessage(e));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="grid2">
      <label>
        Animation file (.svga, .json, .lottie)
        <input
          type="file"
          accept=".svga,.json,.lottie,.png,.webp"
          disabled={uploading}
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        {uploading && <span className="muted">Uploading...</span>}
      </label>
      <label>
        or paste an animation URL
        <input value={animationUrl} placeholder="https://… .json / .lottie / .svga" onChange={(e) => onChange(e.target.value, animationType)} />
      </label>
      <label>
        Format
        <select value={animationType} onChange={(e) => onChange(animationUrl, e.target.value as AnimationType)}>
          <option value="AUTO">Auto (by file extension)</option>
          <option value="LOTTIE">Lottie</option>
          <option value="SVGA">SVGA</option>
        </select>
      </label>
      <div>
        <span className="muted" style={{ fontSize: 12 }}>Live preview</span>
        <AnimationPreview url={animationUrl} declaredType={animationType} />
      </div>
    </div>
  );
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}
