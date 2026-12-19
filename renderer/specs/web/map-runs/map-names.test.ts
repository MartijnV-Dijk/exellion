import { describe, expect, it } from "vitest";
import { mapDisplayName } from "@/web/map-runs/map-names";

describe("mapDisplayName", () => {
  it.each([
    ["MapSwampTower", "Swamp Tower"],
    ["MapUniqueVault", "Unique Vault"],
    ["MapSpring_", "Spring"],
    ["MapAugury", "Augury"],
    ["Abyss_Depths2", "Abyss Depths2"],
  ])("turns %s into %s", (areaId, expected) => {
    expect(mapDisplayName(areaId)).toBe(expected);
  });
});
