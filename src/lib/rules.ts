// M365 waste rules for the upload check. Pure functions: no I/O.

import { anyMatch, DESKTOP_DOWNGRADE, HOLD_CAPABLE, PARAMS, STANDALONE_EXCHANGE, SUITES_WITH_EXCHANGE } from "./config";
import type { AppsReport, DirectoryExport, UsageReport } from "./inputs";

/** Report order = the order to act in: no-risk items first. */
export const RULE_ORDER = ["unassigned", "disabled", "duplicate", "neverUsed", "inactive", "overTier"] as const;
export type RuleId = (typeof RULE_ORDER)[number];

/** Per product: how many were bought and the monthly price of one licence (user input). */
export type Pricing = Record<string, { qty?: number; price?: number }>;

export type Finding = {
  rule: RuleId;
  user?: string;
  products: string[]; // products this finding would remove
  monthly: number; // priced part only
  unpriced: string[];
  /** in the savings total, or only shown (hold check pending / suspected) */
  counted: boolean;
  holdCheck: boolean;
  days?: number; // inactive: days since last activity; null when never active
  neverActive?: boolean;
  suggest?: string; // overTier: plan to consider instead
  count?: number; // unassigned: number of spare licences
};

export type Inputs = {
  usage: UsageReport;
  directory?: DirectoryExport;
  apps?: AppsReport;
  pricing: Pricing;
  keep?: Set<string>; // "don't touch" users
  now?: Date;
};

export type Result = {
  findings: Finding[];
  assigned: Record<string, number>; // product -> assigned count
  holdCapable: boolean;
  totals: { counted: number; pendingHold: number; suspected: number };
  unpricedProducts: string[];
};

const DAY = 86_400_000;

function price(pricing: Pricing, products: string[]) {
  let monthly = 0;
  const unpriced: string[] = [];
  for (const p of products) {
    const v = pricing[p]?.price;
    if (v === undefined || Number.isNaN(v)) unpriced.push(p);
    else monthly += v;
  }
  return { monthly, unpriced };
}

export function analyse(i: Inputs): Result {
  const keep = i.keep ?? new Set<string>();
  const live = i.usage.users.filter((u) => !u.isDeleted && u.products.length > 0);
  const ref = i.usage.refreshDate ?? i.now ?? new Date();

  const assigned: Record<string, number> = {};
  for (const u of live) for (const p of u.products) assigned[p] = (assigned[p] ?? 0) + 1;
  const allProducts = Object.keys(assigned).sort();
  const holdCapable = allProducts.some((p) => anyMatch(HOLD_CAPABLE, p));

  const findings: Finding[] = [];
  const removed = new Set<string>(); // users already advised to drop every licence

  // unassigned: bought more than assigned
  for (const [p, cfg] of Object.entries(i.pricing)) {
    const spare = (cfg.qty ?? 0) - (assigned[p] ?? 0);
    if (spare > 0) {
      const each = price(i.pricing, [p]);
      findings.push({
        rule: "unassigned",
        products: [p],
        count: spare,
        monthly: each.monthly * spare,
        unpriced: each.unpriced,
        counted: true,
        holdCheck: false,
      });
    }
  }

  // disabled: sign-in blocked but still licensed (M365-01). Needs the directory export.
  const blocked = new Map((i.directory?.users ?? []).filter((d) => d.blocked).map((d) => [d.upn, d]));
  for (const u of live) {
    if (keep.has(u.upn) || !blocked.has(u.upn)) continue;
    const { monthly, unpriced } = price(i.pricing, u.products);
    findings.push({
      rule: "disabled",
      user: u.upn,
      products: u.products,
      monthly,
      unpriced,
      counted: !holdCapable,
      holdCheck: holdCapable,
    });
    removed.add(u.upn);
  }

  // inactive: no activity in any service for N days (M365-02 via §7.3); neverUsed: licensed
  // longer than N days with no activity at all
  for (const u of live) {
    if (keep.has(u.upn) || removed.has(u.upn)) continue;
    const graceOver = !u.lastAssigned || ref.getTime() - u.lastAssigned.getTime() > PARAMS.inactiveDays * DAY;
    const days = u.lastActivity ? Math.floor((ref.getTime() - u.lastActivity.getTime()) / DAY) : undefined;
    const inactive = u.lastActivity ? days! > PARAMS.inactiveDays : graceOver;
    if (!inactive) continue;
    const { monthly, unpriced } = price(i.pricing, u.products);
    findings.push({
      rule: u.lastActivity ? "inactive" : "neverUsed",
      user: u.upn,
      products: u.products,
      monthly,
      unpriced,
      counted: !holdCapable,
      holdCheck: holdCapable,
      days,
      neverActive: !u.lastActivity,
    });
    removed.add(u.upn);
  }

  // duplicate: a suite with a mailbox plus a stand-alone Exchange plan (M365-05)
  for (const u of live) {
    if (keep.has(u.upn) || removed.has(u.upn)) continue;
    if (!u.products.some((p) => anyMatch(SUITES_WITH_EXCHANGE, p))) continue;
    const extra = u.products.filter((p) => anyMatch(STANDALONE_EXCHANGE, p));
    if (extra.length === 0) continue;
    const { monthly, unpriced } = price(i.pricing, extra);
    findings.push({ rule: "duplicate", user: u.upn, products: extra, monthly, unpriced, counted: true, holdCheck: false });
  }

  // overTier (suspected): desktop-app plan but no Windows/Mac activity (M365-04). Never counted.
  const apps = new Map((i.apps?.users ?? []).map((a) => [a.upn, a]));
  for (const u of live) {
    if (keep.has(u.upn) || removed.has(u.upn)) continue;
    const a = apps.get(u.upn);
    if (!a || a.desktop) continue;
    for (const p of u.products) {
      const rule = DESKTOP_DOWNGRADE.find((d) => d.match.test(p));
      if (!rule) continue;
      findings.push({
        rule: "overTier",
        user: u.upn,
        products: [p],
        monthly: 0,
        unpriced: [],
        counted: false,
        holdCheck: false,
        suggest: rule.suggest,
      });
    }
  }

  findings.sort((a, b) => RULE_ORDER.indexOf(a.rule) - RULE_ORDER.indexOf(b.rule) || b.monthly - a.monthly);

  const totals = { counted: 0, pendingHold: 0, suspected: 0 };
  for (const f of findings) {
    if (f.rule === "overTier") totals.suspected += 1;
    else if (f.counted) totals.counted += f.monthly;
    else if (f.holdCheck) totals.pendingHold += f.monthly;
  }
  const unpricedProducts = [...new Set(findings.flatMap((f) => f.unpriced))].sort();
  return { findings, assigned, holdCapable, totals, unpricedProducts };
}

/** Free tier view: totals and counts per rule, no per-user detail. */
export function summarise(r: Result) {
  const byRule = Object.fromEntries(RULE_ORDER.map((id) => [id, { count: 0, monthly: 0 }])) as Record<
    RuleId,
    { count: number; monthly: number }
  >;
  for (const f of r.findings) {
    byRule[f.rule].count += f.count ?? 1;
    byRule[f.rule].monthly += f.monthly;
  }
  return byRule;
}
