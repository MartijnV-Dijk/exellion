import { describe, expect, it } from "vitest";
import type { PobSlotComparison, PobStatChange } from "@ipc/types";
import { summariseSlot } from "@/web/price-check/upgrade-check/upgrade-verdict";

function statChange(
  stat: string,
  diff: number,
  overrides: Partial<PobStatChange> = {},
): PobStatChange {
  return {
    stat,
    label: stat,
    before: 100,
    after: 100 + diff,
    diff,
    percent: diff,
    better: diff > 0,
    ...overrides,
  };
}

function slotWith(
  player: PobStatChange[],
  minion?: PobStatChange[],
): PobSlotComparison {
  return {
    slot: "Ring 1",
    label: "Ring 1",
    replacing: "Old Ring",
    player,
    minion,
  };
}

describe("summariseSlot", () => {
  it("calls more damage and more effective HP an upgrade", () => {
    const comparison = slotWith([
      statChange("CombinedDPS", 5),
      statChange("TotalEHP", 3),
    ]);

    const summary = summariseSlot(comparison);
    expect(summary.verdict).toBe("upgrade");
  });

  it("calls less damage and less effective HP a downgrade", () => {
    const comparison = slotWith([
      statChange("CombinedDPS", -5),
      statChange("TotalEHP", -3),
    ]);

    const summary = summariseSlot(comparison);
    expect(summary.verdict).toBe("downgrade");
  });

  it("calls more damage with less effective HP a trade-off", () => {
    const comparison = slotWith([
      statChange("CombinedDPS", 5),
      statChange("TotalEHP", -3),
    ]);

    const summary = summariseSlot(comparison);
    expect(summary.verdict).toBe("trade-off");
  });

  it("ignores changes below half a percent", () => {
    const comparison = slotWith([
      statChange("CombinedDPS", 0.2),
      statChange("TotalEHP", -0.3),
    ]);

    const summary = summariseSlot(comparison);
    expect(summary.verdict).toBe("no-change");
  });

  it("counts a stat that starts from zero by its direction alone", () => {
    const comparison = slotWith([
      statChange("TotalDPS", 500, {
        before: 0,
        after: 500,
        percent: undefined,
      }),
    ]);

    const summary = summariseSlot(comparison);
    expect(summary.verdict).toBe("upgrade");
  });

  it("judges damage by the most complete damage stat present", () => {
    const comparison = slotWith([
      statChange("TotalDPS", -10, { better: false }),
      statChange("CombinedAvg", 4),
    ]);

    const summary = summariseSlot(comparison);
    expect(summary.verdict).toBe("upgrade");
    expect(summary.keyChanges[0].stat).toBe("CombinedAvg");
  });

  it("judges damage by the minion for minion builds", () => {
    const comparison = slotWith(
      [statChange("CombinedDPS", -8)],
      [statChange("CombinedDPS", 12)],
    );

    const summary = summariseSlot(comparison);
    expect(summary.verdict).toBe("upgrade");
  });

  it("lists damage, effective HP, life and energy shield as key changes", () => {
    const comparison = slotWith([
      statChange("CritChance", 2),
      statChange("EnergyShield", 40),
      statChange("TotalEHP", 3),
      statChange("Life", 90),
      statChange("CombinedDPS", 5),
    ]);

    const summary = summariseSlot(comparison);
    expect(summary.keyChanges.map((change) => change.stat)).toEqual([
      "CombinedDPS",
      "TotalEHP",
      "EnergyShield",
      "Life",
    ]);
  });

  it("flags resistances that go down", () => {
    const comparison = slotWith([
      statChange("ColdResist", -21, { before: 75, after: 54 }),
      statChange("FireResist", 10),
      statChange("LightningResistOverCap", -15),
    ]);

    const summary = summariseSlot(comparison);
    expect(summary.resistanceDrops.map((change) => change.stat)).toEqual([
      "ColdResist",
    ]);
  });
});
