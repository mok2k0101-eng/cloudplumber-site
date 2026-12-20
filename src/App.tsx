import { useState } from "react";
import { useTranslation } from "react-i18next";
import { LAUNCHED, writeCookie, type Locale } from "./locale";
import CheckPage from "./CheckPage";
import { applyLocale } from "./i18n";
import { Link } from "./Link";
import { Home } from "./pages/Home";
import { Legal } from "./pages/Legal";
import { Pricing } from "./pages/Pricing";
import { useRoute } from "./router";
import { SITE } from "./site";

export default function App({ initialLocale }: { initialLocale: Locale }) {
  const { t } = useTranslation("checkup");
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const route = useRoute();
  const sample = new URLSearchParams(window.location.search).has("sample");

  function changeLocale(l: Locale) {
    setLocale(l);
    writeCookie(l);
    applyLocale(l);
  }

  return (
    <div className="page">
      <header className="top no-print">
        <Link to="/" className="brand">
          {t("app.brand")}
        </Link>
        <nav>
          <Link to="/check">{t("nav.check")}</Link>
          <Link to="/pricing">{t("nav.pricing")}</Link>
          <label className="lang">
            {t("app.language")}
            <select value={locale} onChange={(e) => changeLocale(e.target.value as Locale)}>
              {LAUNCHED.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </nav>
      </header>

      {SITE.beta && <p className="beta no-print">{t("beta")}</p>}

      {route === "/" && <Home />}
      {route === "/check" && <CheckPage key={String(sample)} locale={locale} sample={sample} />}
      {route === "/pricing" && <Pricing locale={locale} />}
      {route === "/terms" && <Legal doc="terms" />}
      {route === "/privacy" && <Legal doc="privacy" />}
      {route === "/refund" && <Legal doc="refund" />}

      <footer className="muted no-print">
        <nav>
          <Link to="/pricing">{t("nav.pricing")}</Link>
          <Link to="/terms">{t("nav.terms")}</Link>
          <Link to="/privacy">{t("nav.privacy")}</Link>
          <Link to="/refund">{t("nav.refund")}</Link>
        </nav>
        <p>
          {t("contact")}
          <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>
        </p>
        <p>{t("footer")}</p>
        <p>{t("footer2")}</p>
      </footer>
    </div>
  );
}
