"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi, errorMessage } from "@/lib/admin-api";
import type { CmsRow, CmsSection } from "@/lib/types";

const SECTIONS: { id: CmsSection; label: string; help: string }[] = [
  { id: "HOME_TAB", label: "Home tabs", help: "Filter tabs on the home screen. Rooms are filtered by tab ID." },
  { id: "BANNER", label: "Banners", help: "Promo cards at the top of the home screen." },
  { id: "ROOM_TAG", label: "Room tags", help: "Tags a host can pick when creating a room." },
  { id: "GIFT_CAT", label: "Gift categories", help: "Groups for the gift panel." },
  { id: "STORE_CAT", label: "Store categories", help: "Groups for the store." },
];

export default function CmsPage() {
  const [section, setSection] = useState<CmsSection>("HOME_TAB");
  const [rows, setRows] = useState<CmsRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [iconUrl, setIconUrl] = useState("");

  const load = useCallback(() => {
    adminApi<CmsRow[]>(`/api/admin/cms?section=${section}`)
      .then(setRows)
      .catch((e) => setError(errorMessage(e)));
  }, [section]);

  useEffect(() => {
    setError(null);
    load();
  }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await adminApi("/api/admin/cms", {
        body: { section, title, sortOrder, iconUrl: iconUrl || undefined, isActive: true },
      });
      setTitle("");
      setIconUrl("");
      setSortOrder(0);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const toggle = async (row: CmsRow) => {
    setError(null);
    try {
      await adminApi(`/api/admin/cms/${row.id}`, { method: "PATCH", body: { isActive: !row.isActive } });
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const remove = async (row: CmsRow) => {
    if (!window.confirm(`Delete "${row.title}"? This cannot be undone.`)) return;
    setError(null);
    try {
      await adminApi(`/api/admin/cms/${row.id}`, { method: "DELETE" });
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const current = SECTIONS.find((s) => s.id === section)!;

  return (
    <div>
      <h1>CMS</h1>
      <div className="row" style={{ marginBottom: 16 }}>
        {SECTIONS.map((s) => (
          <button key={s.id} className={`tab ${section === s.id ? "active" : ""}`} onClick={() => setSection(s.id)}>
            {s.label}
          </button>
        ))}
      </div>
      <p className="muted" style={{ marginTop: 0 }}>{current.help}</p>
      {error && <p className="error">{error}</p>}

      <form className="card" onSubmit={create} style={{ marginBottom: 16 }}>
        <div className="grid2">
          <label>Title<input value={title} onChange={(e) => setTitle(e.target.value)} required /></label>
          <label>Sort order<input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} /></label>
          <label style={{ gridColumn: "1 / -1" }}>Icon or image URL (optional)<input value={iconUrl} onChange={(e) => setIconUrl(e.target.value)} /></label>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <div className="spacer" />
          <button className="primary" disabled={!title}>Add to {current.label.toLowerCase()}</button>
        </div>
      </form>

      <div className="card">
        <table>
          <thead><tr><th>Order</th><th>Title</th><th>ID</th><th>Status</th><th /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.sortOrder}</td>
                <td>{r.title}</td>
                <td className="muted">{r.id.slice(0, 8)}</td>
                <td><span className={`badge ${r.isActive ? "ok" : "off"}`}>{r.isActive ? "shown" : "hidden"}</span></td>
                <td className="row" style={{ justifyContent: "flex-end" }}>
                  <button onClick={() => toggle(r)}>{r.isActive ? "Hide" : "Show"}</button>
                  <button className="danger" onClick={() => remove(r)}>Delete</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="muted">Nothing here yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
