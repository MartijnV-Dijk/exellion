import type { MapRun } from "@ipc/types";

const MINUTE = 60_000;

export function mapRun(overrides: Partial<MapRun> = {}): MapRun {
  const startedAt = overrides.startedAt ?? Date.now();
  return {
    id: `1-${startedAt}`,
    areaId: "MapSwampTower",
    areaLevel: 79,
    seed: 1,
    character: "Shadow",
    startedAt,
    lastActiveAt: startedAt + 5 * MINUTE,
    activeMs: 5 * MINUTE,
    entries: 1,
    deaths: 0,
    sideAreas: [],
    finished: true,
    ...overrides,
  };
}
