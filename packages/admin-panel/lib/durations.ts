/** Ban lengths offered to staff. The backend accepts 1 to 8760 hours, or null for permanent. */
export const DURATIONS: { label: string; hours: number | null }[] = [
  { label: "1 hour", hours: 1 },
  { label: "6 hours", hours: 6 },
  { label: "24 hours", hours: 24 },
  { label: "3 days", hours: 72 },
  { label: "7 days", hours: 168 },
  { label: "30 days", hours: 720 },
  { label: "1 year (max)", hours: 8760 },
  { label: "Permanent", hours: null },
];

export function durationLabel(hours: number | null): string {
  return DURATIONS.find((d) => d.hours === hours)?.label.toLowerCase() ?? "permanently";
}
