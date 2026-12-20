// 【初始值】parameters and product tables. Kept as data, not logic, so they can be
// tuned without touching the rules. Product names are matched in upper case against the
// "Assigned Products" / "Licenses" text in Microsoft's exports.
// TODO(verify): patterns were written from Microsoft's documented product names, not from a
// real export; confirm against an export from the test tenant before launch.

export const PARAMS = {
  /** M365-02: no activity in any service for more than N days. */
  inactiveDays: 90,
};

/** Suites that already include an Exchange Online mailbox. */
export const SUITES_WITH_EXCHANGE: RegExp[] = [
  /MICROSOFT 365 BUSINESS (BASIC|STANDARD|PREMIUM)/,
  /OFFICE 365 E[135]\b/,
  /MICROSOFT 365 E[35]\b/,
  /MICROSOFT 365 F3\b/,
  /OFFICE 365 F3\b/,
];

/** Stand-alone Exchange plans that duplicate a suite's mailbox (M365-05). */
export const STANDALONE_EXCHANGE: RegExp[] = [/^EXCHANGE ONLINE \(PLAN [12]\)$/, /^EXCHANGE ONLINE KIOSK$/];

/**
 * Products that can put a mailbox on litigation hold or archive.
 * If the tenant holds any of these, licence-removal advice is marked "check hold status"
 * and left out of the savings total (§7.1 step 3): better to under-report than to cause a
 * compliance incident.
 */
export const HOLD_CAPABLE: RegExp[] = [
  /MICROSOFT 365 BUSINESS PREMIUM/,
  /\bE3\b/,
  /\bE5\b/,
  /EXCHANGE ONLINE \(PLAN 2\)/,
  /EXCHANGE ONLINE ARCHIVING/,
];

/** M365-04 (suspected): plans that include desktop Office apps, and the plan to suggest instead. */
export const DESKTOP_DOWNGRADE: { match: RegExp; suggest: string }[] = [
  { match: /MICROSOFT 365 BUSINESS STANDARD/, suggest: "Microsoft 365 Business Basic" },
  { match: /MICROSOFT 365 BUSINESS PREMIUM/, suggest: "Microsoft 365 Business Basic + Intune / Defender" },
  { match: /OFFICE 365 E3\b/, suggest: "Office 365 E1" },
  { match: /MICROSOFT 365 E3\b/, suggest: "Microsoft 365 E3 (no Windows/apps) / F3" },
  { match: /MICROSOFT 365 APPS FOR (BUSINESS|ENTERPRISE)/, suggest: "—" },
];

export const anyMatch = (patterns: RegExp[], product: string) => patterns.some((p) => p.test(product));
