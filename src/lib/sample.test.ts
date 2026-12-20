import { describe, expect, it } from "vitest";
import { analyse } from "./rules";
import { SAMPLE } from "./sample";

describe("sample report", () => {
  it("shows every rule with known totals", () => {
    const s = SAMPLE();
    const r = analyse({ ...s });
    expect([...new Set(r.findings.map((f) => f.rule))]).toEqual(["unassigned", "disabled", "duplicate", "neverUsed", "inactive", "overTier"]);
    expect(r.totals).toEqual({ counted: 1730, pendingHold: 0, suspected: 2 });
    expect(r.unpricedProducts).toEqual([]);
  });
});
