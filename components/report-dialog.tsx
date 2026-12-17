"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";

const REASONS = ["Harassment", "Spam", "Inappropriate content", "Hate speech", "Other"];

type Props = {
  targetUserId: string;
  targetName: string;
  roomId?: string;
  onClose: () => void;
};

/** Lets a user report another user. Reports are reviewed by Official and Main Admin staff. */
export function ReportDialog({ targetUserId, targetName, roomId, onClose }: Props) {
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await api("/api/moderation/reports", {
        body: { targetUserId, roomId, reason, details: details.trim() || undefined },
      });
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-2xl bg-card p-5 text-card-foreground">
        {done ? (
          <>
            <h2 className="text-lg font-semibold">Report sent</h2>
            <p className="mt-2 text-sm text-muted-foreground">Thanks. Our team will review it.</p>
            <button onClick={onClose} className="mt-5 h-11 w-full rounded-xl bg-primary text-primary-foreground">
              Done
            </button>
          </>
        ) : (
          <>
            <h2 className="text-lg font-semibold">Report {targetName}</h2>
            <label className="mt-4 block text-sm text-muted-foreground" htmlFor="report-reason">Reason</label>
            <select
              id="report-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-3"
            >
              {REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
            <label className="mt-4 block text-sm text-muted-foreground" htmlFor="report-details">Details (optional)</label>
            <textarea
              id="report-details"
              value={details}
              maxLength={1000}
              onChange={(e) => setDetails(e.target.value)}
              rows={3}
              className="mt-1 w-full rounded-xl border border-border bg-background p-3"
            />
            {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
            <div className="mt-5 flex gap-3">
              <button onClick={onClose} className="h-11 flex-1 rounded-xl border border-border">Cancel</button>
              <button onClick={submit} disabled={busy} className="h-11 flex-1 rounded-xl bg-destructive text-white disabled:opacity-60">
                {busy ? "Sending..." : "Submit"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
