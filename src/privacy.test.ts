// Trust promise: the page never sends the uploaded data anywhere. Fail the build if any
// network API shows up in the app's own source.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f) ? [p] : [];
  });

const src = files(fileURLToPath(new URL(".", import.meta.url)));

describe("no network calls", () => {
  it("source uses no fetch, XHR, WebSocket or beacon", () => {
    const banned = /\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\b/;
    expect(src.filter((f) => banned.test(readFileSync(f, "utf-8")))).toEqual([]);
  });

  it("only locale.ts touches browser storage, and only for the language choice", () => {
    const storage = /\b(localStorage|sessionStorage|indexedDB)\b/;
    expect(src.filter((f) => storage.test(readFileSync(f, "utf-8"))).map((f) => f.split(/[\\/]/).pop())).toEqual(["locale.ts"]);
    const locale = readFileSync(src.find((f) => f.endsWith("locale.ts"))!, "utf-8");
    expect(locale).not.toMatch(/sessionStorage|indexedDB/);
    expect([...locale.matchAll(/localStorage\.(\w+)\(([^,)]*)/g)].map((m) => [m[1], m[2]])).toEqual([
      ["getItem", "STORAGE_KEY"],
      ["setItem", "STORAGE_KEY"],
    ]);
  });
});
