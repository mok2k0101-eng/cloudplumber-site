// Every literal t("...") key used in the source must exist in both languages.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const dir = fileURLToPath(new URL(".", import.meta.url));
const files = (d: string): string[] =>
  readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) && !/\.test\./.test(f) ? [p] : [];
  });
const keys = new Set(files(dir).flatMap((f) => [...readFileSync(f, "utf-8").matchAll(/\bt\(\s*"([^"]+)"/g)].map((m) => m[1])));
const load = (loc: string) => JSON.parse(readFileSync(new URL(`../locales/${loc}/checkup.json`, import.meta.url), "utf-8"));
const get = (o: unknown, key: string) => key.split(".").reduce<any>((a, k) => (a == null ? a : a[k]), o);

describe("literal translation keys", () => {
  for (const loc of ["zh-TW", "en"]) {
    it(`exist in ${loc}`, () => {
      const data = load(loc);
      expect([...keys].filter((k) => typeof get(data, k) !== "string")).toEqual([]);
    });
  }
});
