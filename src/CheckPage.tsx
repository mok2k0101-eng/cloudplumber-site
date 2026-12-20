import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Locale } from "./locale";
import { PARAMS } from "./lib/config";
import { parseExport, type AppsReport, type DirectoryExport, type UsageReport } from "./lib/inputs";
import { analyse, RULE_ORDER, summarise, type Finding, type Pricing, type Result } from "./lib/rules";
import { SAMPLE } from "./lib/sample";

type Loaded = { name: string; kind: string; count: number };

// Payment isn't wired yet. In local development `?unlock` shows the paid views.
const DEV_UNLOCK = import.meta.env.DEV && new URLSearchParams(window.location.search).has("unlock");

export default function CheckPage({ locale, sample }: { locale: Locale; sample: boolean }) {
  const { t } = useTranslation("checkup");
  const [s] = useState(() => (sample ? SAMPLE() : undefined));
  const [usage, setUsage] = useState<UsageReport | undefined>(s?.usage);
  const [directory, setDirectory] = useState<DirectoryExport | undefined>(s?.directory);
  const [apps, setApps] = useState<AppsReport | undefined>(s?.apps);
  const [loaded, setLoaded] = useState<Loaded[]>([]);
  const [pricing, setPricing] = useState<Pricing>(s?.pricing ?? {});
  const [keep, setKeep] = useState<Set<string>>(new Set());
  const [view, setView] = useState<"none" | "detail" | "boss" | "upgrade">("none");

  const money = useMemo(
    () => new Intl.NumberFormat(locale, { style: "currency", currency: "TWD", maximumFractionDigits: 0 }),
    [locale],
  );
  const fmt = (n: number) => money.format(n);

  async function onFiles(files: FileList | null) {
    const out: Loaded[] = [];
    for (const f of Array.from(files ?? [])) {
      const p = parseExport(await f.text()); // read locally; never uploaded
      if (p.kind === "usage") setUsage(p);
      if (p.kind === "directory") setDirectory(p);
      if (p.kind === "apps") setApps(p);
      out.push({ name: f.name, kind: p.kind, count: p.kind === "unknown" ? 0 : p.users.length });
    }
    setLoaded(out);
  }

  const result: Result | undefined = useMemo(
    () => (usage ? analyse({ usage, directory, apps, pricing, keep }) : undefined),
    [usage, directory, apps, pricing, keep],
  );

  function setPrice(product: string, field: "qty" | "price", value: string) {
    const n = value === "" ? undefined : Number(value);
    setPricing((p) => ({ ...p, [product]: { ...p[product], [field]: n } }));
  }

  const unlocked = DEV_UNLOCK;
  const missingUsage = loaded.length > 0 && !usage;
  const openPaid = (v: "detail" | "boss") => setView(unlocked ? v : "upgrade");

  return (
    <div className="page">
      {sample && <p className="sample no-print">{t("sample.banner")}</p>}

      <section className="trust no-print">
        <h2>{t("trust.title")}</h2>
        <p>{t("trust.body")}</p>
      </section>

      <section className="no-print">
        <h2>{t("export.title")}</h2>
        <ul className="exports">
          {(["usage", "directory", "apps"] as const).map((k) => (
            <li key={k}>
              <strong>{t(`export.${k}.name`)}</strong>
              <div className="muted">{t(`export.${k}.how`)}</div>
            </li>
          ))}
        </ul>
        <p className="note">{t("export.concealed")}</p>
      </section>

      <section className="no-print">
        <h2>{t("upload.title")}</h2>
        <input type="file" accept=".csv,text/csv" multiple onChange={(e) => onFiles(e.target.files)} />
        <p className="muted">{t("upload.hint")}</p>
        <ul>
          {loaded.map((l) => (
            <li key={l.name} className={l.kind === "unknown" ? "warn" : "ok"}>
              {l.kind === "unknown" ? t("upload.unknown", { name: l.name }) : t(`upload.${l.kind}`, { count: l.count })}
            </li>
          ))}
        </ul>
        {missingUsage && <p className="warn">{t("upload.needUsage")}</p>}
      </section>

      {result && (
        <>
          <section className="no-print">
            <h2>{t("products.title")}</h2>
            <p className="muted">{t("products.hint")}</p>
            <table>
              <thead>
                <tr>
                  <th>{t("products.product")}</th>
                  <th>{t("products.assigned")}</th>
                  <th>{t("products.qty")}</th>
                  <th>{t("products.price")}</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(result.assigned)
                  .sort()
                  .map(([p, n]) => (
                    <tr key={p}>
                      <td>{p}</td>
                      <td className="num">{n}</td>
                      <td>
                        <input type="number" min={0} value={pricing[p]?.qty ?? ""} onChange={(e) => setPrice(p, "qty", e.target.value)} />
                      </td>
                      <td>
                        <input type="number" min={0} value={pricing[p]?.price ?? ""} onChange={(e) => setPrice(p, "price", e.target.value)} />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </section>

          <Results result={result} usage={usage!} fmt={fmt} onPaid={openPaid} />

          {view === "detail" && <Detail result={result} fmt={fmt} keep={keep} setKeep={setKeep} />}
          {view === "boss" && <Boss result={result} fmt={fmt} />}
        </>
      )}

      {view === "upgrade" && (
        <div className="dialog no-print" role="dialog" aria-modal="true">
          <div className="dialog-box">
            <h2>{t("paid.upgradeTitle")}</h2>
            <p>{t("paid.upgradeBody")}</p>
            <p className="warn">{t("paid.notOpen")}</p>
            <button onClick={() => setView("none")}>{t("paid.close")}</button>
          </div>
        </div>
      )}

    </div>
  );
}

function Results({
  result,
  usage,
  fmt,
  onPaid,
}: {
  result: Result;
  usage: UsageReport;
  fmt: (n: number) => string;
  onPaid: (v: "detail" | "boss") => void;
}) {
  const { t } = useTranslation("checkup");
  const by = summarise(result);
  const any = result.findings.length > 0;
  return (
    <section className="no-print">
      <h2>{t("result.title")}</h2>
      <div className="headline">
        <div className="muted">{t("result.monthly")}</div>
        <div className="big">{fmt(result.totals.counted)}</div>
        <div>{t("result.yearly", { amount: fmt(result.totals.counted * 12) })}</div>
      </div>
      {result.totals.pendingHold > 0 && <p className="warn">{t("result.pendingHold", { amount: fmt(result.totals.pendingHold) })}</p>}
      {result.totals.suspected > 0 && <p>{t("result.suspected", { count: result.totals.suspected })}</p>}
      {!any && <p>{t("result.none")}</p>}
      {result.unpricedProducts.length > 0 && <p className="warn">{t("result.unpriced", { list: result.unpricedProducts.join(", ") })}</p>}
      {usage.concealed && <p className="note">{t("result.concealed")}</p>}

      <ul className="rules">
        {RULE_ORDER.filter((r) => by[r].count > 0).map((r) => (
          <li key={r}>
            <strong>{t(`rule.${r}.name`, { days: PARAMS.inactiveDays })}</strong>
            <span>{t("result.items", { count: by[r].count })}</span>
            {r !== "overTier" && <span>{t("result.perMonth", { amount: fmt(by[r].monthly) })}</span>}
            <div className="muted">{t(`rule.${r}.why`, { days: PARAMS.inactiveDays })}</div>
          </li>
        ))}
      </ul>

      {result.holdCapable && result.totals.pendingHold > 0 && (
        <div className="note">
          <strong>{t("hold.title")}</strong>
          <p>{t("hold.body")}</p>
        </div>
      )}

      {any && (
        <div className="paid">
          <h3>{t("paid.title")}</h3>
          <button onClick={() => onPaid("detail")}>{t("paid.detail")}</button>
          <button onClick={() => onPaid("boss")}>{t("paid.boss")}</button>
        </div>
      )}
    </section>
  );
}

function note(f: Finding, t: (k: string, o?: Record<string, unknown>) => string) {
  const parts: string[] = [];
  if (f.holdCheck) parts.push(t("detail.hold"));
  if (f.neverActive) parts.push(t("detail.neverActive"));
  else if (f.days !== undefined) parts.push(t("detail.days", { days: f.days }));
  if (f.suggest) parts.push(t("detail.suggest", { plan: f.suggest }));
  if (f.count) parts.push(t("detail.count", { count: f.count }));
  return parts.join("；");
}

function Detail({
  result,
  fmt,
  keep,
  setKeep,
}: {
  result: Result;
  fmt: (n: number) => string;
  keep: Set<string>;
  setKeep: (s: Set<string>) => void;
}) {
  const { t } = useTranslation("checkup");
  const toggle = (u: string) => {
    const s = new Set(keep);
    if (s.has(u)) s.delete(u);
    else s.add(u);
    setKeep(s);
  };
  return (
    <section className="no-print">
      <h2>{t("paid.detail")}</h2>
      <table>
        <thead>
          <tr>
            <th>{t("detail.keep")}</th>
            <th>{t("detail.user")}</th>
            <th>{t("detail.rule")}</th>
            <th>{t("detail.products")}</th>
            <th>{t("detail.monthly")}</th>
            <th>{t("detail.note")}</th>
          </tr>
        </thead>
        <tbody>
          {result.findings.map((f, i) => (
            <tr key={i}>
              <td>{f.user && <input type="checkbox" checked={keep.has(f.user)} onChange={() => toggle(f.user!)} />}</td>
              <td>{f.user ?? "—"}</td>
              <td>{t(`rule.${f.rule}.name`, { days: PARAMS.inactiveDays })}</td>
              <td>{f.products.join(", ")}</td>
              <td className="num">{f.rule === "overTier" ? "—" : fmt(f.monthly)}</td>
              <td>{note(f, t)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Boss({ result, fmt }: { result: Result; fmt: (n: number) => string }) {
  const { t } = useTranslation("checkup");
  const by = summarise(result);
  const hold = result.findings.filter((f) => f.holdCheck);
  const holdAmount = hold.reduce((s, f) => s + f.monthly, 0);
  return (
    <section className="boss">
      <h2>{t("boss.title")}</h2>
      <p className="big">
        {t("boss.headline", { monthly: fmt(result.totals.counted), yearly: fmt(result.totals.counted * 12) })}
      </p>
      <p>{t("boss.intro")}</p>
      <ol>
        {RULE_ORDER.filter((r) => by[r].count > 0).map((r) => (
          <li key={r}>{t(`boss.${r}`, { count: by[r].count, amount: fmt(by[r].monthly) })}</li>
        ))}
      </ol>
      {hold.length > 0 && <p className="warn">{t("boss.hold", { count: hold.length, amount: fmt(holdAmount) })}</p>}
      <p className="muted">{t("boss.footer")}</p>
      <button className="no-print" onClick={() => window.print()}>
        {t("boss.print")}
      </button>
    </section>
  );
}
