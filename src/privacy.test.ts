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

describe("no network calls", () => {
  it("source uses no fetch, XHR, WebSocket, beacon or storage", () => {
    const banned = /\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|localStorage|sessionStorage|indexedDB)\b/;
    const hits = files(fileURLToPath(new URL(".", import.meta.url))).filter((f) => banned.test(readFileSync(f, "utf-8")));
    expect(hits).toEqual([]);
  });
});
