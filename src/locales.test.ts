// Keys built at run time (t(`home.faq.${q}.q`)) are invisible to scripts/check_locales.py,
// so check them here against both launched locales.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RULE_ORDER } from "./lib/rules";

const load = (loc: string) => JSON.parse(readFileSync(new URL(`../locales/${loc}/checkup.json`, import.meta.url), "utf-8"));
const get = (o: unknown, key: string) => key.split(".").reduce<any>((a, k) => (a == null ? a : a[k]), o);

const keys = [
  ...["leavers", "spare", "duplicate"].flatMap((p) => [`home.pains.${p}.title`, `home.pains.${p}.body`]),
  ...["export", "drop", "see"].flatMap((p) => [`home.steps.${p}.title`, `home.steps.${p}.body`]),
  ...["local", "noAccount", "readOnly", "noChange"].map((p) => `home.trust.${p}`),
  ...["change", "where", "role", "names", "azure", "invoice", "price"].flatMap((p) => [`home.faq.${p}.q`, `home.faq.${p}.a`]),
  ...["total", "categories", "local", "detail", "order", "boss"].map((p) => `pricing.feature.${p}`),
  ...RULE_ORDER.flatMap((r) => [`rule.${r}.name`, `rule.${r}.why`, `boss.${r}`]),
  ...(["usage", "directory", "apps"] as const).flatMap((k) => [`export.${k}.name`, `export.${k}.how`, `upload.${k}`]),
  ...Object.entries({ terms: 9, privacy: 8, refund: 5 }).flatMap(([doc, n]) => [
    `legal.${doc}.title`,
    ...Array.from({ length: n }, (_, i) => [`legal.${doc}.s${i + 1}.title`, `legal.${doc}.s${i + 1}.body`]).flat(),
  ]),
];

describe("dynamic translation keys", () => {
  for (const loc of ["zh-TW", "en"]) {
    it(`exist in ${loc}`, () => {
      const data = load(loc);
      expect(keys.filter((k) => typeof get(data, k) !== "string")).toEqual([]);
    });
  }
});
