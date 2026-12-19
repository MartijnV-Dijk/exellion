import { describe, expect, it } from "vitest";
import { formatDuration, mapDisplayName } from "@/dashboard/map-run-format";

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
