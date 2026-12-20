// Language selection: ?lang= in the URL, then a saved manual choice, then the browser, then English.

export const LAUNCHED = ["zh-TW", "en"] as const;
export type Locale = (typeof LAUNCHED)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const COOKIE_NAME = "cp_locale";

function launchedOr(locale: string, fallback: Locale): Locale {
  return (LAUNCHED as readonly string[]).includes(locale) ? (locale as Locale) : fallback;
}

function isSimplified(tag: string): boolean {
  const parts = tag.split("-");
  return parts.includes("hans") || (parts.length > 1 && (parts[1] === "cn" || parts[1] === "sg"));
}

/** Map one BCP-47 tag per the §15.2 table; null when the language family isn't covered. */
export function mapLanguageTag(tag: string): Locale | null {
  const t = (tag || "").trim().toLowerCase().replace(/_/g, "-");
  if (!t || t === "*") return null;
  const primary = t.split("-")[0];
  if (primary === "zh") return launchedOr(isSimplified(t) ? "zh-CN" : "zh-TW", "zh-TW");
  if (primary === "en") return "en";
  if (primary === "ja") return launchedOr("ja", "en");
  if (primary === "vi") return launchedOr("vi", "en");
  return null;
}

export function resolveFromList(prefs: readonly string[]): Locale {
  for (const p of prefs) {
    const m = mapLanguageTag(p);
    if (m) return m;
  }
  return DEFAULT_LOCALE;
}

export interface LocaleInputs {
  urlLang?: string | null; // 0. ?lang= (ad landing pages)
  userPref?: string | null; // 1. user_preferences.locale (manual choice, signed in)
  cookie?: string | null; // 1'. manual choice before sign-in
  browser?: readonly string[]; // 2. navigator.languages
}

/** §15.2 priority: URL > saved manual choice > browser > English. */
export function resolveLocale(i: LocaleInputs): Locale {
  for (const explicit of [i.urlLang, i.userPref, i.cookie]) {
    const m = explicit ? mapLanguageTag(explicit) : null;
    if (m) return m;
  }
  return resolveFromList(i.browser ?? []);
}

export function readCookie(): string | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_NAME}=([^;]*)`));
  return m ? decodeURIComponent(m[1]) : null;
}

export function writeCookie(locale: Locale | null): void {
  if (locale) {
    document.cookie = `${COOKIE_NAME}=${encodeURIComponent(locale)}; path=/; max-age=31536000; samesite=lax; secure`;
  } else {
    document.cookie = `${COOKIE_NAME}=; path=/; max-age=0; samesite=lax; secure`;
  }
}
