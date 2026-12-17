"use client";

export function OfflineRetryButton() {
  return (
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="h-12 rounded-xl gradient-primary px-8 text-sm font-semibold text-primary-foreground"
    >
      Retry
    </button>
  );
}
