import { useTranslation } from "react-i18next";
import type { Locale } from "../locale";
import { Link } from "../Link";
import { SITE } from "../site";

const FREE = ["total", "categories", "local"] as const;
const PAID = ["total", "categories", "local", "detail", "order", "boss"] as const;

export function Pricing({ locale }: { locale: Locale }) {
  const { t } = useTranslation("checkup");
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: SITE.checkCurrency, maximumFractionDigits: 0 });
  const price = money.format(SITE.checkPrice);
  return (
    <section>
      <h1>{t("pricing.title")}</h1>
      <div className="plans">
        <div className="plan">
          <h2>{t("pricing.free.name")}</h2>
          <p className="big">{money.format(0)}</p>
          <ul>
            {FREE.map((f) => (
              <li key={f}>{t(`pricing.feature.${f}`)}</li>
            ))}
          </ul>
          <Link to="/check" className="button">
            {t("home.hero.cta")}
          </Link>
        </div>
        <div className="plan">
          <h2>{t("pricing.check.name")}</h2>
          <p className="big">{price}</p>
          <p className="muted">{t("pricing.check.unit")}</p>
          <ul>
            {PAID.map((f) => (
              <li key={f}>{t(`pricing.feature.${f}`)}</li>
            ))}
          </ul>
          <button disabled={!SITE.paymentOpen}>{t("pricing.check.buy")}</button>
          {!SITE.paymentOpen && <p className="warn">{t("paid.notOpen")}</p>}
        </div>
      </div>
      <p className="muted">{t("pricing.note")}</p>
      <p className="muted">{t("pricing.invoice")}</p>
    </section>
  );
}
