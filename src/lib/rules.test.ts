import { describe, expect, it } from "vitest";
import { parseCsv } from "./csv";
import { parseDate, parseExport, splitProducts, type AppsReport, type DirectoryExport, type UsageReport } from "./inputs";
import { analyse, summarise } from "./rules";

// Header line copied from Microsoft Graph getOffice365ActiveUserDetail CSV example.
const H =
  "Report Refresh Date,User Principal Name,Display Name,Is Deleted,Deleted Date,Has Exchange License,Has OneDrive License,Has SharePoint License,Has Skype For Business License,Has Yammer License,Has Teams License,Exchange Last Activity Date,OneDrive Last Activity Date,SharePoint Last Activity Date,Skype For Business Last Activity Date,Yammer Last Activity Date,Teams Last Activity Date,Exchange License Assign Date,OneDrive License Assign Date,SharePoint License Assign Date,Skype For Business License Assign Date,Yammer License Assign Date,Teams License Assign Date,Assigned Products";
const row = (upn: string, last: string, assigned: string, products: string, deleted = "False") =>
  `2026-12-15,${upn},x,${deleted},,True,True,True,False,False,True,${last},,,,,${last},${assigned},,,,,,${products}`;

function usage(rows: string[]): UsageReport {
  const p = parseExport("\uFEFF" + [H, ...rows].join("\r\n"));
  if (p.kind !== "usage") throw new Error("not usage");
  return p;
}

describe("csv", () => {
  it("handles quotes, escaped quotes and CRLF", () => {
    expect(parseCsv('a,"b,c","d ""e"""\r\n1,2,3\n')).toEqual([
      ["a", "b,c", 'd "e"'],
      ["1", "2", "3"],
    ]);
  });
  it("parses both date styles", () => {
    expect(parseDate("2026-12-01")?.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(parseDate("12/1/2026")?.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(parseDate("")).toBeNull();
  });
  it("splits products and drops Unlicensed", () => {
    expect(splitProducts("Microsoft 365 Business Standard+Exchange Online (Plan 1)")).toEqual([
      "MICROSOFT 365 BUSINESS STANDARD",
      "EXCHANGE ONLINE (PLAN 1)",
    ]);
    expect(splitProducts("Unlicensed")).toEqual([]);
  });
});

describe("analyse", () => {
  const STD = "MICROSOFT 365 BUSINESS STANDARD";
  const PREM = "MICROSOFT 365 BUSINESS PREMIUM";
  const EXO = "EXCHANGE ONLINE (PLAN 1)";
  const pricing = { [STD]: { qty: 6, price: 400 }, [EXO]: { price: 130 } };

  const base = usage([
    row("active@c.tw", "2026-12-10", "2025-01-01", "Microsoft 365 Business Standard"),
    row("idle@c.tw", "2026-08-01", "2025-01-01", "Microsoft 365 Business Standard"),
    row("never@c.tw", "", "2025-01-01", "Microsoft 365 Business Standard"),
    row("newbie@c.tw", "", "2026-12-01", "Microsoft 365 Business Standard"),
    row("dup@c.tw", "2026-12-10", "2025-01-01", "Microsoft 365 Business Standard+Exchange Online (Plan 1)"),
    row("gone@c.tw", "2026-01-01", "2025-01-01", "Microsoft 365 Business Standard", "True"),
  ]);

  it("finds inactive, never-used, duplicate and unassigned; skips new and deleted users", () => {
    const r = analyse({ usage: base, pricing });
    const ids = r.findings.map((f) => `${f.rule}:${f.user ?? f.products[0]}`);
    expect(ids).toEqual(["unassigned:" + STD, "duplicate:dup@c.tw", "neverUsed:never@c.tw", "inactive:idle@c.tw"]);
    expect(r.assigned[STD]).toBe(5);
    // 1 spare STD (400) + EXO duplicate (130) + 2 inactive STD (800)
    expect(r.totals.counted).toBe(1330);
    expect(r.holdCapable).toBe(false);
    expect(summarise(r).inactive).toEqual({ count: 1, monthly: 400 });
    expect(summarise(r).neverUsed).toEqual({ count: 1, monthly: 400 });
  });

  it("does not count licence removal when the tenant can hold mailboxes", () => {
    const u = usage([
      row("idle@c.tw", "2026-01-01", "2025-01-01", "Microsoft 365 Business Premium"),
      row("ok@c.tw", "2026-12-10", "2025-01-01", "Microsoft 365 Business Premium"),
    ]);
    const r = analyse({ usage: u, pricing: { [PREM]: { price: 700 } } });
    expect(r.holdCapable).toBe(true);
    expect(r.findings[0]).toMatchObject({ rule: "inactive", counted: false, holdCheck: true });
    expect(r.totals).toEqual({ counted: 0, pendingHold: 700, suspected: 0 });
  });

  it("uses the directory export for blocked accounts and does not double count them", () => {
    const directory: DirectoryExport = { kind: "directory", users: [{ upn: "idle@c.tw", blocked: true, products: [STD] }] };
    const r = analyse({ usage: base, directory, pricing });
    const idle = r.findings.filter((f) => f.user === "idle@c.tw");
    expect(idle.map((f) => f.rule)).toEqual(["disabled"]);
  });

  it("flags desktop plans without desktop use as suspected only", () => {
    const apps: AppsReport = { kind: "apps", users: [{ upn: "active@c.tw", desktop: false }] };
    const r = analyse({ usage: base, apps, pricing });
    const f = r.findings.find((x) => x.rule === "overTier");
    expect(f).toMatchObject({ user: "active@c.tw", counted: false, monthly: 0 });
    expect(r.totals.suspected).toBe(1);
  });

  it("respects don't-touch users and reports unpriced products", () => {
    const r = analyse({ usage: base, pricing: { [STD]: { qty: 5 } }, keep: new Set(["idle@c.tw", "never@c.tw"]) });
    expect(r.findings.map((f) => f.rule)).toEqual(["duplicate"]);
    expect(r.unpricedProducts).toEqual([EXO]);
  });

  it("detects concealed reports", () => {
    expect(usage([row("0123456789abcdef0123456789abcdef", "2026-12-10", "2025-01-01", "x")]).concealed).toBe(true);
  });
});

describe("other exports", () => {
  it("recognises the active users export", () => {
    const p = parseExport(
      'Block credential,Display name,Licenses,User principal name\r\nTrue,A,"Microsoft 365 Business Basic+Exchange Online (Plan 1)",A@C.TW\r\n',
    );
    expect(p).toEqual({
      kind: "directory",
      users: [{ upn: "a@c.tw", blocked: true, products: ["MICROSOFT 365 BUSINESS BASIC", "EXCHANGE ONLINE (PLAN 1)"] }],
    });
  });
  it("recognises the Microsoft 365 Apps usage export", () => {
    const p = parseExport("Report Refresh Date,User Principal Name,Windows,Mac,Mobile,Web\n2026-12-15,b@c.tw,No,No,Yes,Yes\n");
    expect(p).toEqual({ kind: "apps", users: [{ upn: "b@c.tw", desktop: false }] });
  });
  it("rejects anything else", () => {
    expect(parseExport("foo,bar\n1,2").kind).toBe("unknown");
  });
});
