import { describe, expect, it } from "vitest";
import type { LootItem } from "@ipc/types";
import type { ParsedItem } from "@/parser";
import {
  formatDivines,
  latestLootCurrency,
  lootDivines,
  lootDivinesPerHour,
  lootItemFrom,
  runLootDivines,
} from "@/web/map-runs/loot";
import { mapRun } from "../../dashboard/map-run-fixtures";

const exalted = { abbrev: "ex", perDivine: 100 };

function loot(overrides: Partial<LootItem> = {}): LootItem {
  return {
    name: "Exalted Orb",
    stackSize: 1,
    divineValue: 0.01,
    currency: exalted,
    addedAt: 0,
    ...overrides,
  };
}

describe("lootItemFrom", () => {
  it("keeps the name and the whole stack", () => {
    const item = {
      info: { name: "Exalted Orb" },
      stackSize: { value: 12, max: 20 },
    } as ParsedItem;

    expect(lootItemFrom(item, 0.01, exalted, 5)).toEqual({
      name: "Exalted Orb",
      stackSize: 12,
      divineValue: 0.01,
      currency: exalted,
      addedAt: 5,
    });
  });

  it("counts single items as a stack of one", () => {
    const item = { info: { name: "Gloom Loop" } } as ParsedItem;

    expect(lootItemFrom(item, null, exalted, 0).stackSize).toBe(1);
  });
});

describe("loot value", () => {
  it("multiplies the unit price by the stack size", () => {
    expect(lootDivines(loot({ stackSize: 12 }))).toBeCloseTo(0.12);
  });

  it("counts unpriced items as zero", () => {
    expect(lootDivines(loot({ divineValue: null }))).toBe(0);
  });

  it("adds up a run's loot", () => {
    const run = mapRun({
      loot: [
        loot({ stackSize: 10 }),
        loot({ name: "Divine Orb", divineValue: 1 }),
      ],
    });

    expect(runLootDivines(run)).toBeCloseTo(1.1);
  });

  it("treats a run without loot as zero", () => {
    expect(runLootDivines(mapRun())).toBe(0);
  });
});

describe("formatDivines", () => {
  it("shows small values in the core currency", () => {
    expect(formatDivines(0.12, exalted)).toBe("12 ex");
    expect(formatDivines(0.035, exalted)).toBe("3.5 ex");
  });

  it("shows a divine or more in divines", () => {
    expect(formatDivines(2.456, exalted)).toBe("2.46 div");
  });

  it("falls back to divines without an exchange rate", () => {
    expect(formatDivines(0.5, null)).toBe("0.50 div");
  });
});

describe("latestLootCurrency", () => {
  it("uses the exchange rate of the most recent loot", () => {
    const runs = [
      mapRun({
        id: "a",
        loot: [loot({ addedAt: 1, currency: { abbrev: "ex", perDivine: 90 } })],
      }),
      mapRun({
        id: "b",
        loot: [
          loot({ addedAt: 2, currency: { abbrev: "ex", perDivine: 110 } }),
        ],
      }),
    ];

    expect(latestLootCurrency(runs)?.perDivine).toBe(110);
  });

  it("has no rate without loot", () => {
    expect(latestLootCurrency([mapRun()])).toBeNull();
  });
});

describe("lootDivinesPerHour", () => {
  it("divides loot by the map time of runs that have loot", () => {
    const runs = [
      mapRun({
        id: "a",
        activeMs: 30 * 60_000,
        loot: [loot({ divineValue: 1 })],
      }),
      mapRun({
        id: "b",
        activeMs: 30 * 60_000,
        loot: [loot({ divineValue: 2 })],
      }),
      mapRun({ id: "no-loot", activeMs: 60 * 60_000 }),
    ];

    expect(lootDivinesPerHour(runs)).toBeCloseTo(3);
  });

  it("has no rate when nothing was logged", () => {
    expect(lootDivinesPerHour([mapRun()])).toBeNull();
  });
});
