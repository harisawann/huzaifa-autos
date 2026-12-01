export const locales = ["en", "ur"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
export function getDir(locale: Locale) {
  return locale === "ur" ? "rtl" : "ltr";
}
