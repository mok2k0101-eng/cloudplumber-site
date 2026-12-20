import { useTranslation } from "react-i18next";
import { Link } from "../Link";

const PAINS = ["leavers", "spare", "duplicate"] as const;
const STEPS = ["export", "drop", "see"] as const;
const TRUST = ["local", "noAccount", "readOnly", "noChange"] as const;
const FAQ = ["change", "where", "role", "names", "azure", "invoice", "price"] as const;

export function Home() {
  const { t } = useTranslation("checkup");
  return (
    <>
      <section className="hero">
        <h1>{t("home.hero.title")}</h1>
        <p className="lead">{t("home.hero.sub")}</p>
        <div className="cta">
          <Link to="/check" className="button">
            {t("home.hero.cta")}
          </Link>
          <Link to="/check?sample=1" className="button secondary">
            {t("home.hero.sample")}
          </Link>
        </div>
        <p className="muted">{t("home.hero.noCard")}</p>
      </section>

      <section>
        <h2>{t("home.pains.title")}</h2>
        <ul className="cards">
          {PAINS.map((p) => (
            <li key={p}>
              <strong>{t(`home.pains.${p}.title`)}</strong>
              <p>{t(`home.pains.${p}.body`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>{t("home.steps.title")}</h2>
        <ol className="steps">
          {STEPS.map((s) => (
            <li key={s}>
              <strong>{t(`home.steps.${s}.title`)}</strong>
              <p>{t(`home.steps.${s}.body`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="trust">
        <h2>{t("home.trust.title")}</h2>
        <ul>
          {TRUST.map((k) => (
            <li key={k}>{t(`home.trust.${k}`)}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2>{t("home.faq.title")}</h2>
        <dl className="faq">
          {FAQ.map((q) => (
            <div key={q}>
              <dt>{t(`home.faq.${q}.q`)}</dt>
              <dd>{t(`home.faq.${q}.a`)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="hero">
        <Link to="/check" className="button">
          {t("home.hero.cta")}
        </Link>
      </section>
    </>
  );
}
