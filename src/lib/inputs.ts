// Map Microsoft 365 admin center exports to typed records. Header names vary between the
// admin center export and the Graph report CSV, so columns are found by alias.

import { toTable, type Table } from "./csv";

export type UsageUser = {
  upn: string;
  isDeleted: boolean;
  products: string[];
  lastActivity: Date | null; // latest activity across all services
  lastAssigned: Date | null; // latest licence assign date across services
};
export type UsageReport = { kind: "usage"; refreshDate: Date | null; users: UsageUser[]; concealed: boolean };
export type DirectoryUser = { upn: string; blocked: boolean; products: string[] };
export type DirectoryExport = { kind: "directory"; users: DirectoryUser[] };
export type AppsUser = { upn: string; desktop: boolean };
export type AppsReport = { kind: "apps"; users: AppsUser[] };
export type Parsed = UsageReport | DirectoryExport | AppsReport | { kind: "unknown" };

const A = {
  upn: ["userprincipalname", "username"],
  refresh: ["reportrefreshdate"],
  deleted: ["isdeleted"],
  products: ["assignedproducts"],
  licenses: ["licenses"],
  blocked: ["blockcredential", "signinblocked"],
  enabled: ["accountenabled"],
  windows: ["windows", "activityonwindowsdevices", "windowsdevices"],
  mac: ["mac", "activityonmacdevices", "macdevices"],
};

const pick = (row: Record<string, string>, names: string[]) => {
  for (const n of names) if (row[n] !== undefined) return row[n];
  return undefined;
};
const has = (t: Table, names: string[]) => names.some((n) => t.headers.includes(n));

export function parseBool(v: string | undefined): boolean {
  return ["true", "yes", "1", "是", "y"].includes((v ?? "").trim().toLowerCase());
}

/** yyyy-mm-dd, yyyy/m/d or m/d/yyyy (admin center exports use either), as UTC midnight. */
export function parseDate(v: string | undefined): Date | null {
  const s = (v ?? "").trim();
  if (!s) return null;
  let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return new Date(Date.UTC(+m[3], +m[1] - 1, +m[2]));
  return null;
}

export function splitProducts(v: string | undefined): string[] {
  const s = (v ?? "").trim();
  if (!s || /^unlicensed$/i.test(s)) return [];
  return [...new Set(s.split(/[+;|]/).map((p) => p.trim().toUpperCase()).filter(Boolean))];
}

const maxDate = (ds: (Date | null)[]) =>
  ds.reduce<Date | null>((a, d) => (d && (!a || d > a) ? d : a), null);

/** Concealed reports replace names with 32-character hex hashes. */
export const looksConcealed = (upn: string) => /^[0-9a-f]{32}$/i.test(upn);

export function parseExport(text: string): Parsed {
  const t = toTable(text);
  if (has(t, A.products) && t.headers.some((h) => h.endsWith("lastactivitydate"))) {
    const activity = t.headers.filter((h) => h.endsWith("lastactivitydate"));
    const assigned = t.headers.filter((h) => h.endsWith("licenseassigndate"));
    const users = t.rows.map((r) => ({
      upn: (pick(r, A.upn) ?? "").toLowerCase(),
      isDeleted: parseBool(pick(r, A.deleted)),
      products: splitProducts(pick(r, A.products)),
      lastActivity: maxDate(activity.map((h) => parseDate(r[h]))),
      lastAssigned: maxDate(assigned.map((h) => parseDate(r[h]))),
    }));
    return {
      kind: "usage",
      refreshDate: maxDate(t.rows.map((r) => parseDate(pick(r, A.refresh)))),
      users,
      concealed: users.length > 0 && users.every((u) => looksConcealed(u.upn)),
    };
  }
  if (has(t, A.upn) && has(t, A.licenses) && (has(t, A.blocked) || has(t, A.enabled))) {
    return {
      kind: "directory",
      users: t.rows.map((r) => {
        const blocked = pick(r, A.blocked);
        return {
          upn: (pick(r, A.upn) ?? "").toLowerCase(),
          blocked: blocked !== undefined ? parseBool(blocked) : !parseBool(pick(r, A.enabled)),
          products: splitProducts(pick(r, A.licenses)),
        };
      }),
    };
  }
  if (has(t, A.upn) && has(t, A.windows) && has(t, A.mac)) {
    return {
      kind: "apps",
      users: t.rows.map((r) => ({
        upn: (pick(r, A.upn) ?? "").toLowerCase(),
        desktop: parseBool(pick(r, A.windows)) || parseBool(pick(r, A.mac)),
      })),
    };
  }
  return { kind: "unknown" };
}
