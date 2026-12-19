import { describe, expect, it } from "vitest";
import type { LootItem, MapRun, Waystone } from "../../ipc/types";
import { keepAddedDetails } from "../src/map-runs/keep-added-details";

const replayedRun: MapRun = {
  id: "2220311282-1766404800000",
  areaId: "MapSwampTower",
  areaLevel: 79,
  seed: 2220311282,
  character: "Shadow",
  startedAt: 1766404800000,
  lastActiveAt: 1766405100000,
  activeMs: 300000,
  entries: 1,
  deaths: 0,
  sideAreas: [],
  finished: true,
};

const waystone: Waystone = {
  name: "Waystone (Tier 15)",
  tier: 15,
  monsterLevel: 79,
  rarity: "Rare",
  isCorrupted: false,
  modifiers: [],
};

const loot: LootItem[] = [
  {
    name: "Exalted Orb",
    stackSize: 3,
    divineValue: 0.01,
    currency: { abbrev: "ex", perDivine: 100 },
    addedAt: 1766405200000,
  },
];

describe("keepAddedDetails", () => {
  it("keeps the stored waystone and loot when a replayed run has none", () => {
    const merged = keepAddedDetails(replayedRun, {
      ...replayedRun,
      waystone,
      loot,
    });

    expect(merged.waystone).toEqual(waystone);
    expect(merged.loot).toEqual(loot);
  });

  it("uses newer loot from the live run", () => {
    const newerLoot = [...loot, { ...loot[0], addedAt: 1766405300000 }];

    const merged = keepAddedDetails(
      { ...replayedRun, loot: newerLoot },
      { ...replayedRun, loot },
    );

    expect(merged.loot).toEqual(newerLoot);
  });

  it("takes everything else from the incoming run", () => {
    const merged = keepAddedDetails(
      { ...replayedRun, activeMs: 400000 },
      { ...replayedRun, waystone },
    );

    expect(merged.activeMs).toBe(400000);
  });

  it("works for runs that were never stored", () => {
    expect(keepAddedDetails(replayedRun)).toEqual({
      ...replayedRun,
      waystone: undefined,
      loot: undefined,
    });
  });
});
