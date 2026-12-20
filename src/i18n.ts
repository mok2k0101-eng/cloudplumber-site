import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { LAUNCHED, type Locale } from "./locale";

// Only the checkup namespace, shared with the rest of the product under locales/.
const files = import.meta.glob("../locales/*/checkup.json", { eager: true, import: "default" }) as Record<
  string,
  Record<string, unknown>
>;
const resources: Record<string, { checkup: Record<string, unknown> }> = {};
for (const [path, data] of Object.entries(files)) {
  const m = path.match(/locales\/([^/]+)\/checkup\.json$/);
  if (m) resources[m[1]] = { checkup: data };
}

export function initI18n(locale: Locale) {
  document.documentElement.lang = locale;
  return i18n.use(initReactI18next).init({
    resources,
    lng: locale,
    fallbackLng: "en",
    supportedLngs: [...LAUNCHED],
    ns: ["checkup"],
    defaultNS: "checkup",
    interpolation: { escapeValue: false },
    returnNull: false,
  });
}

export function applyLocale(locale: Locale) {
  document.documentElement.lang = locale;
  return i18n.changeLanguage(locale);
}
