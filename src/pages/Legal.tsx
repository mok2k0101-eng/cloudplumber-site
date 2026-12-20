import { useTranslation } from "react-i18next";
import { SITE } from "../site";

// Section counts per document; text lives in locales/*/checkup.json under legal.<doc>.sN.
const SECTIONS = { terms: 9, privacy: 8, refund: 5 } as const;

export function Legal({ doc }: { doc: keyof typeof SECTIONS }) {
  const { t } = useTranslation("checkup");
  const vars = {
    operator: SITE.operatorName || t("legal.tbdName"),
    email: SITE.contactEmail || t("legal.tbdEmail"),
    updated: SITE.legalUpdated,
  };
  return (
    <section className="legal">
      {SITE.legalDraft && <p className="note">{t("legal.draft")}</p>}
      <h1>{t(`legal.${doc}.title`)}</h1>
      <p className="muted">{t("legal.updated", vars)}</p>
      {Array.from({ length: SECTIONS[doc] }, (_, i) => (
        <div key={i}>
          <h2>{t(`legal.${doc}.s${i + 1}.title`)}</h2>
          <p>{t(`legal.${doc}.s${i + 1}.body`, vars)}</p>
        </div>
      ))}
    </section>
  );
}
