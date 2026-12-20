// Language selection: ?lang= in the URL, then a saved manual choice, then the browser, then English.

export const LAUNCHED = ["zh-TW", "en"] as const;
export type Locale = (typeof LAUNCHED)[number];
export const DEFAULT_LOCALE: Locale = "en";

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

/**
 * Browser default: Chinese if any of the visitor's browser languages is Chinese (zh, zh-TW,
 * zh-Hant…), otherwise English. Looks past the first entry because many Taiwanese machines
 * list en-US first with zh-TW behind it.
 */
export function resolveFromList(prefs: readonly string[]): Locale {
  return prefs.some((p) => mapLanguageTag(p) === "zh-TW") ? "zh-TW" : DEFAULT_LOCALE;
}

export interface LocaleInputs {
  urlLang?: string | null; // 1. ?lang= in the link
  saved?: string | null; // 2. the visitor's own earlier choice
  browser?: readonly string[]; // 3. navigator.languages
}

/** Priority: ?lang= in the URL > saved manual choice > browser language > English. */
export function resolveLocale(i: LocaleInputs): Locale {
  for (const explicit of [i.urlLang, i.saved]) {
    const m = explicit ? mapLanguageTag(explicit) : null;
    if (m) return m;
  }
  return resolveFromList(i.browser ?? []);
}

// The one thing the site keeps in the browser: the language the visitor picked.
export const STORAGE_KEY = "cp_locale";

export function readSaved(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function writeSaved(locale: Locale): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // storage blocked (e.g. strict privacy mode): the choice lasts for this visit only
  }
}

/** Earlier versions kept the choice in a cookie; carry it over once, then drop the cookie. */
export function migrateCookie(): void {
  const m = document.cookie.match(new RegExp(`(?:^|; )${STORAGE_KEY}=([^;]*)`));
  if (!m) return;
  const old = mapLanguageTag(decodeURIComponent(m[1]));
  if (old && !readSaved()) writeSaved(old);
  document.cookie = `${STORAGE_KEY}=; path=/; max-age=0; samesite=lax; secure`;
}
