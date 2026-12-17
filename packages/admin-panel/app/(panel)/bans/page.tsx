"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi, errorMessage } from "@/lib/admin-api";
import type { Ban } from "@/lib/types";
import { DURATIONS } from "@/lib/durations";

export default function BansPage() {
  const [activeOnly, setActiveOnly] = useState(true);
  const [rows, setRows] = useState<Ban[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Create-ban form
  const [scope, setScope] = useState<"ACCOUNT" | "DEVICE">("ACCOUNT");
  const [userId, setUserId] = useState("");
  const [deviceId, setDeviceId] = useState("");
  const [hours, setHours] = useState<number | null>(24);
  const [reason, setReason] = useState("");

  const load = useCallback(() => {
    adminApi<Ban[]>(`/api/admin/moderation/bans?active=${activeOnly}`)
      .then(setRows)
      .catch((e) => setError(errorMessage(e)));
  }, [activeOnly]);

  useEffect(() => {
    setError(null);
    load();
  }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await adminApi("/api/admin/moderation/bans", {
        body: {
          scope,
          ...(scope === "ACCOUNT" ? { userId } : { deviceId: deviceId || undefined, userId: userId || undefined }),
          durationHours: hours,
          reason,
        },
      });
      setMessage("Ban created");
      setReason("");
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const lift = async (ban: Ban) => {
    if (!window.confirm("Lift this ban?")) return;
    setError(null);
    try {
      await adminApi(`/api/admin/moderation/bans/${ban.id}/lift`, { method: "POST" });
      setMessage("Ban lifted");
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const unbanUser = async (user: { id: string; username: string }) => {
    if (!window.confirm(`Lift all active account bans for ${user.username}?`)) return;
    setError(null);
    try {
      await adminApi(`/api/admin/moderation/users/${user.id}/unban`, { method: "POST" });
      setMessage(`Unbanned ${user.username}`);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div>
      <h1>Bans</h1>
      {error && <p className="error">{error}</p>}
      {message && <p className="ok-text">{message}</p>}

      <form className="card" onSubmit={create} style={{ marginBottom: 16 }}>
        <h2>New ban</h2>
        <div className="grid2">
          <label>Scope
            <select value={scope} onChange={(e) => setScope(e.target.value as "ACCOUNT" | "DEVICE")}>
              <option value="ACCOUNT">Account</option>
              <option value="DEVICE">Device</option>
            </select>
          </label>
          <label>Length
            <select value={hours ?? "perm"} onChange={(e) => setHours(e.target.value === "perm" ? null : Number(e.target.value))}>
              {DURATIONS.map((d) => <option key={d.label} value={d.hours ?? "perm"}>{d.label}</option>)}
            </select>
          </label>
          <label>User ID (UUID)<input value={userId} onChange={(e) => setUserId(e.target.value)} required={scope === "ACCOUNT"} /></label>
          {scope === "DEVICE" && (
            <label>Device ID (leave empty to use the user's last device)<input value={deviceId} onChange={(e) => setDeviceId(e.target.value)} /></label>
          )}
          <label style={{ gridColumn: "1 / -1" }}>Reason<input value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} required /></label>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <div className="spacer" />
          <button className="primary" disabled={!reason}>Create ban</button>
        </div>
      </form>

      <div className="card">
        <div className="row" style={{ marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>{activeOnly ? "Active bans" : "All bans"}</h2>
          <div className="spacer" />
          <button onClick={() => setActiveOnly((v) => !v)}>{activeOnly ? "Show all" : "Show active only"}</button>
        </div>
        <table>
          <thead>
            <tr><th>Target</th><th>Scope</th><th>Reason</th><th>Expires</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id}>
                <td>{b.user ? `${b.user.username} (UID ${b.user.uid})` : `Device ${b.deviceId?.slice(0, 8) ?? "—"}`}</td>
                <td>{b.scope}</td>
                <td className="muted">{b.reason}</td>
                <td>{b.expiresAt ? new Date(b.expiresAt).toLocaleString() : "Permanent"}</td>
                <td><span className={`badge ${b.liftedAt ? "" : "off"}`}>{b.liftedAt ? "lifted" : "active"}</span></td>
                <td className="row" style={{ justifyContent: "flex-end" }}>
                  {!b.liftedAt && <button onClick={() => lift(b)}>Lift</button>}
                  {!b.liftedAt && b.user && <button className="danger" onClick={() => unbanUser(b.user!)}>Unban user</button>}
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="muted">No bans.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
