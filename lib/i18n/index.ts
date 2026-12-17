import { en, type Messages } from "./en";
import { bn } from "./bn";
import { hi } from "./hi";
import { ur } from "./ur";
import { fil } from "./fil";
import { ps } from "./ps";
import { ar } from "./ar";

export type Locale = "en" | "bn" | "hi" | "ur" | "fil" | "ps" | "ar";
export type MessageKey = keyof Messages;

export const LOCALES: { code: Locale; name: string; dir: "ltr" | "rtl" }[] = [
  { code: "en", name: "English", dir: "ltr" },
  { code: "bn", name: "বাংলা", dir: "ltr" },
  { code: "hi", name: "हिन्दी", dir: "ltr" },
  { code: "ur", name: "اردو", dir: "rtl" },
  { code: "fil", name: "Filipino", dir: "ltr" },
  { code: "ps", name: "پښتو", dir: "rtl" },
  { code: "ar", name: "العربية", dir: "rtl" },
];

export const CATALOGS: Record<Locale, Messages> = { en, bn, hi, ur, fil, ps, ar };

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_KEY = "lol.locale";

export function isLocale(value: string | null): value is Locale {
  return LOCALES.some((l) => l.code === value);
}

/** Replaces {name} placeholders with the given values. */
export function format(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`));
}
