"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi, errorMessage } from "@/lib/admin-api";
import type { Report } from "@/lib/types";
import { DURATIONS, durationLabel } from "@/lib/durations";

type Status = "OPEN" | "ACTIONED" | "DISMISSED";

export default function ReportsPage() {
  const [status, setStatus] = useState<Status>("OPEN");
  const [rows, setRows] = useState<Report[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(() => {
    adminApi<Report[]>(`/api/admin/moderation/reports?status=${status}`)
      .then(setRows)
      .catch((e) => setError(errorMessage(e)));
  }, [status]);

  useEffect(() => {
    setError(null);
    load();
  }, [load]);

  const act = async (r: Report, action: "DISMISS" | "BAN_ACCOUNT" | "BAN_DEVICE", durationHours: number | null) => {
    setError(null);
    setMessage(null);
    try {
      await adminApi(`/api/admin/moderation/reports/${r.id}/action`, {
        body: { action, durationHours, reason: `Report: ${r.reason}` },
      });
      setMessage(action === "DISMISS" ? "Report dismissed" : `Applied ${action === "BAN_ACCOUNT" ? "account" : "device"} ban`);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <div>
      <div className="row" style={{ marginBottom: 16 }}>
        <h1 style={{ margin: 0 }}>Reports</h1>
        <div className="spacer" />
        {(["OPEN", "ACTIONED", "DISMISSED"] as Status[]).map((s) => (
          <button key={s} className={`tab ${status === s ? "active" : ""}`} onClick={() => setStatus(s)}>
            {s.toLowerCase()}
          </button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      {message && <p className="ok-text">{message}</p>}

      <div style={{ display: "grid", gap: 12 }}>
        {rows.map((r) => (
          <ReportCard key={r.id} report={r} onAct={act} />
        ))}
        {rows.length === 0 && <p className="muted">No {status.toLowerCase()} reports.</p>}
      </div>
    </div>
  );
}

function ReportCard({
  report: r,
  onAct,
}: {
  report: Report;
  onAct: (r: Report, action: "DISMISS" | "BAN_ACCOUNT" | "BAN_DEVICE", durationHours: number | null) => void;
}) {
  const [duration, setDuration] = useState<number | null>(24);
  const open = r.status === "OPEN";
  const confirmAct = (action: "DISMISS" | "BAN_ACCOUNT" | "BAN_DEVICE") => {
    const what = action === "DISMISS" ? "dismiss this report" : `${action === "BAN_ACCOUNT" ? "ban the account" : "ban the device"} for ${durationLabel(duration)}`;
    if (window.confirm(`Are you sure you want to ${what}?`)) onAct(r, action, action === "DISMISS" ? null : duration);
  };

  return (
    <div className="card">
      <div className="row">
        <strong>{r.targetUser.username}</strong>
        <span className="muted">UID {r.targetUser.uid}</span>
        {r.targetUser.isBanned && <span className="badge off">banned</span>}
        <div className="spacer" />
        <span className="muted">{new Date(r.createdAt).toLocaleString()}</span>
      </div>
      <p style={{ margin: "8px 0" }}>
        <span className="badge">{r.reason}</span>
        {r.details && <span style={{ marginLeft: 8 }}>{r.details}</span>}
      </p>
      <p className="muted" style={{ margin: "4px 0" }}>
        Reported by {r.reporter.username} (UID {r.reporter.uid}){r.roomId ? ` · room ${r.roomId.slice(0, 8)}` : ""}
      </p>
      {open && (
        <div className="row" style={{ marginTop: 12 }}>
          <label style={{ minWidth: 160 }}>
            Ban length
            <select value={duration ?? "perm"} onChange={(e) => setDuration(e.target.value === "perm" ? null : Number(e.target.value))}>
              {DURATIONS.map((d) => (
                <option key={d.label} value={d.hours ?? "perm"}>{d.label}</option>
              ))}
            </select>
          </label>
          <div className="spacer" />
          <button onClick={() => confirmAct("DISMISS")}>Dismiss</button>
          <button className="danger" onClick={() => confirmAct("BAN_ACCOUNT")}>Ban account</button>
          <button className="danger" onClick={() => confirmAct("BAN_DEVICE")} disabled={!r.targetUser.lastDeviceId}>Ban device</button>
        </div>
      )}
    </div>
  );
}
