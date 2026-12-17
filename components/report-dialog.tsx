"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useI18n } from "@/components/i18n-provider";
import { en } from "@/lib/i18n/en";

const REASON_KEYS = ["reasonHarassment", "reasonSpam", "reasonInappropriate", "reasonHate", "reasonOther"] as const;

type Props = {
  targetUserId: string;
  targetName: string;
  roomId?: string;
  onClose: () => void;
};

/** Lets a user report another user. Reports are reviewed by Official and Main Admin staff. */
export function ReportDialog({ targetUserId, targetName, roomId, onClose }: Props) {
  const { t } = useI18n();
  const [reason, setReason] = useState<string>(REASON_KEYS[0]);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await api("/api/moderation/reports", {
        body: { targetUserId, roomId, reason: en[reason as keyof typeof en], details: details.trim() || undefined },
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
            <h2 className="text-lg font-semibold">{t("reportSent")}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{t("reportThanks")}</p>
            <button onClick={onClose} className="mt-5 h-11 w-full rounded-xl bg-primary text-primary-foreground">
              {t("done")}
            </button>
          </>
        ) : (
          <>
            <h2 className="text-lg font-semibold">{t("reportTitle", { name: targetName })}</h2>
            <label className="mt-4 block text-sm text-muted-foreground" htmlFor="report-reason">{t("reason")}</label>
            <select
              id="report-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-3"
            >
              {REASON_KEYS.map((k) => (
                <option key={k} value={k}>{t(k)}</option>
              ))}
            </select>
            <label className="mt-4 block text-sm text-muted-foreground" htmlFor="report-details">{t("details")}</label>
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
              <button onClick={onClose} className="h-11 flex-1 rounded-xl border border-border">{t("cancel")}</button>
              <button onClick={submit} disabled={busy} className="h-11 flex-1 rounded-xl bg-destructive text-[hsl(46_100%_86%)] disabled:opacity-60">
                {busy ? t("sending") : t("submit")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
