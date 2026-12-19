import { describe, expect, it } from "vitest";
import {
  formatDuration,
  mapDisplayName,
  waystoneBonusSummary,
  waystoneModifierText,
} from "@/dashboard/map-run-format";

describe("mapDisplayName", () => {
  it.each([
    ["MapSwampTower", "Swamp Tower"],
    ["MapUniqueVault", "Unique Vault"],
    ["MapSpring_", "Spring"],
    ["MapAugury", "Augury"],
  ])("turns %s into %s", (areaId, expected) => {
    expect(mapDisplayName(areaId)).toBe(expected);
  });
});

describe("formatDuration", () => {
  it.each([
    [45_000, "0:45"],
    [5 * 60_000 + 3_000, "5:03"],
    [2 * 3_600_000 + 4 * 60_000, "2:04:00"],
  ])("formats %d ms as %s", (milliseconds, expected) => {
    expect(formatDuration(milliseconds)).toBe(expected);
  });
});

describe("waystoneModifierText", () => {
  it("puts the roll into the modifier text", () => {
    expect(
      waystoneModifierText({ matcher: "#% more Monster Life", roll: 20 }),
    ).toBe("20% more Monster Life");
  });

  it("keeps modifiers without a roll as they are", () => {
    expect(waystoneModifierText({ matcher: "Monsters are Armoured" })).toBe(
      "Monsters are Armoured",
    );
  });
});

describe("waystoneBonusSummary", () => {
  it("lists only the bonuses the waystone has", () => {
    expect(
      waystoneBonusSummary({
        name: "Waystone (Tier 14)",
        tier: 14,
        monsterLevel: 78,
        rarity: "Rare",
        isCorrupted: false,
        itemRarity: 52,
        packSize: 9,
        modifiers: [],
      }),
    ).toBe("+52% rarity, +9% pack size");
  });
});
