import { beforeEach, describe, expect, it } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { parseClipboard } from "@/parser";
import { waystoneFromItem } from "@/web/map-runs/waystone";
import { RareMap, RareMapFakeAllProps } from "../../Parser/items";

describe("waystoneFromItem", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("keeps tier, monster level, bonuses and modifiers", () => {
    const item = parseClipboard(RareMap.rawText)._unsafeUnwrap();

    const waystone = waystoneFromItem(item);

    expect(waystone).toMatchObject({
      tier: 14,
      monsterLevel: 78,
      rarity: "Rare",
      isCorrupted: false,
      itemRarity: 52,
      packSize: 9,
      monsterRarity: 23,
      dropChance: 95,
      revives: 2,
    });
    expect(waystone?.modifiers).toContainEqual({
      matcher: "#% more Monster Life",
      roll: 20,
    });
  });

  it("marks corrupted waystones", () => {
    const item = parseClipboard(RareMapFakeAllProps.rawText)._unsafeUnwrap();

    expect(waystoneFromItem(item)?.isCorrupted).toBe(true);
  });

  it("returns nothing for items that are not waystones", () => {
    const item = parseClipboard(
      "Item Class: Rings\nRarity: Rare\nGloom Loop\nSapphire Ring\n--------\nItem Level: 74\n--------\n+14% to Cold Resistance (implicit)",
    )._unsafeUnwrap();

    expect(waystoneFromItem(item)).toBeNull();
  });
});
