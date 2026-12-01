import type { Locale } from "./config";
import type { Dictionary } from "./dictionaries/en";
import { en } from "./dictionaries/en";
import { ur } from "./dictionaries/ur";

const dictionaries: Record<Locale, Dictionary> = { en, ur };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

/** Pick the Urdu text when viewing in Urdu and it exists, otherwise fall back to English. */
export function localized(locale: Locale, en: string, ur?: string | null): string {
  return locale === "ur" && ur ? ur : en;
}
