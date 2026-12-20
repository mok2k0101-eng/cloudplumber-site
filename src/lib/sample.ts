// Fictitious sample tenant for the "see a sample report" button. Addresses use example.com, which is reserved for examples.

import { parseExport, type AppsReport, type DirectoryExport, type UsageReport } from "./inputs";
import type { Pricing } from "./rules";

const H =
  "Report Refresh Date,User Principal Name,Display Name,Is Deleted,Deleted Date,Exchange Last Activity Date,OneDrive Last Activity Date,SharePoint Last Activity Date,Teams Last Activity Date,Exchange License Assign Date,Assigned Products";
const STD = "Microsoft 365 Business Standard";
const BASIC = "Microsoft 365 Business Basic";
const EXO = "Exchange Online (Plan 1)";
const users: [string, string, string][] = [
  ["ceo", "2026-12-14", STD],
  ["sales01", "2026-12-14", STD],
  ["sales02", "2026-12-12", STD],
  ["sales03", "2026-07-02", STD], // left in July
  ["acct01", "2026-12-13", `${STD}+${EXO}`], // duplicate mailbox licence
  ["acct02", "2026-12-14", STD],
  ["factory01", "2026-12-10", BASIC],
  ["factory02", "2026-12-09", BASIC],
  ["factory03", "", BASIC], // never used
  ["intern01", "2026-05-30", BASIC], // internship ended
  ["design01", "2026-12-14", STD],
  ["old-pm", "2026-04-18", STD], // blocked after leaving
];

const usageCsv = [
  H,
  ...users.map(([u, d, p]) => `2026-12-15,${u}@example.com,${u},False,,${d},${d},,${d},2025-03-01,${p}`),
].join("\n");
const directoryCsv = ["User principal name,Block credential,Licenses", ...users.map(([u, , p]) => `${u}@example.com,${u === "old-pm" ? "True" : "False"},${p}`)].join("\n");
const appsCsv = [
  "User Principal Name,Windows,Mac,Mobile,Web",
  ...users.map(([u]) => `${u}@example.com,${u === "sales02" || u === "acct02" ? "No" : "Yes"},No,Yes,Yes`),
].join("\n");

export function SAMPLE(): { usage: UsageReport; directory: DirectoryExport; apps: AppsReport; pricing: Pricing } {
  return {
    usage: parseExport(usageCsv) as UsageReport,
    directory: parseExport(directoryCsv) as DirectoryExport,
    apps: parseExport(appsCsv) as AppsReport,
    // Sample prices for illustration only, not Microsoft list prices.
    pricing: {
      [STD.toUpperCase()]: { qty: 9, price: 400 },
      [BASIC.toUpperCase()]: { qty: 4, price: 200 },
      [EXO.toUpperCase()]: { qty: 1, price: 130 },
    },
  };
}
