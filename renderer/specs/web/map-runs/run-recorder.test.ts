import { beforeEach, describe, expect, it } from "vitest";
import type { ClientLogEvent, LootItem, MapRun, Waystone } from "@ipc/types";
import { RunRecorder } from "@/web/map-runs/run-recorder";

const MINUTE = 60_000;
const START = Date.parse("2025/12/22 13:00:00");

function zone(
  minute: number,
  areaId: string,
  seed: number,
  areaLevel = 79,
): ClientLogEvent {
  return {
    ts: START + minute * MINUTE,
    ms: 0,
    type: "load-zone",
    zone: areaId.toLowerCase(),
    areaId,
    areaLevel,
    seed,
  };
}

function death(minute: number): ClientLogEvent {
  return {
    ts: START + minute * MINUTE,
    ms: 0,
    type: "player-death",
    charName: "Shadow",
  };
}

function levelUp(minute: number, charName: string): ClientLogEvent {
  return {
    ts: START + minute * MINUTE,
    ms: 0,
    type: "level-up",
    charName,
    charClass: "Shadow",
    level: 94,
  };
}

function gameStart(minute: number): ClientLogEvent {
  return { ts: START + minute * MINUTE, ms: 0, type: "game-start" };
}

function afk(minute: number, isAfk: boolean): ClientLogEvent {
  return { ts: START + minute * MINUTE, ms: 0, type: "afk", isAfk };
}

describe("RunRecorder", () => {
  let recorder: RunRecorder;
  let latestRuns: Map<string, MapRun>;

  function feed(...events: ClientLogEvent[]) {
    for (const event of events) {
      for (const run of recorder.handle(event)) latestRuns.set(run.id, run);
    }
    return [...latestRuns.values()];
  }

  beforeEach(() => {
    recorder = new RunRecorder();
    latestRuns = new Map();
  });

  it("starts a run when you enter a map", () => {
    const [run] = feed(zone(0, "MapSwampTower", 2220311282));

    expect(run).toMatchObject({
      areaId: "MapSwampTower",
      areaLevel: 79,
      seed: 2220311282,
      startedAt: START,
      entries: 1,
      finished: false,
    });
  });

  it("counts only time spent in the map, not in the hideout", () => {
    const [run] = feed(
      zone(0, "MapSwampTower", 2220311282),
      zone(3, "HideoutLimestone", 1, 65),
      zone(4, "MapSwampTower", 2220311282),
      zone(6, "HideoutLimestone", 1, 65),
    );

    expect(run.activeMs).toBe(5 * MINUTE);
    expect(run.entries).toBe(2);
    expect(run.lastActiveAt).toBe(START + 6 * MINUTE);
  });

  it("counts side areas entered from the map as part of the run", () => {
    const [run] = feed(
      zone(0, "MapAugury", 118237127, 80),
      zone(7, "Abyss_Depths2", 2651466307, 81),
      zone(9, "MapAugury", 118237127, 80),
      zone(10, "HideoutLimestone", 1, 65),
    );

    expect(run.activeMs).toBe(10 * MINUTE);
    expect(run.sideAreas).toEqual(["Abyss_Depths2"]);
  });

  it("does not count areas entered from the hideout", () => {
    const [run] = feed(
      zone(0, "MapAugury", 118237127, 80),
      zone(2, "HideoutLimestone", 1, 65),
      zone(3, "Abyss_Hub", 3769464375, 22),
      zone(5, "HideoutLimestone", 1, 65),
    );

    expect(run.activeMs).toBe(2 * MINUTE);
    expect(run.sideAreas).toEqual([]);
  });

  it("does not count campaign zones reached from a map", () => {
    const [run] = feed(
      zone(0, "MapCanyon", 2126886773, 80),
      zone(4, "G2_13", 3743321833, 38),
      zone(30, "HideoutLimestone", 1, 65),
    );

    expect(run.activeMs).toBe(4 * MINUTE);
    expect(run.sideAreas).toEqual([]);
  });

  it("pauses the clock while you are AFK in a map", () => {
    const [run] = feed(
      zone(0, "MapPenitentiary", 2564434450, 80),
      afk(15, true),
      afk(122, false),
      zone(131, "HideoutLimestone", 1, 65),
    );

    expect(run.activeMs).toBe(24 * MINUTE);
  });

  it("resumes the clock when a zone loads while still marked AFK", () => {
    const [run] = feed(
      zone(0, "MapPenitentiary", 2564434450, 80),
      afk(5, true),
      zone(60, "HideoutLimestone", 1, 65),
      zone(61, "MapPenitentiary", 2564434450, 80),
      zone(64, "HideoutLimestone", 1, 65),
    );

    expect(run.activeMs).toBe(8 * MINUTE);
  });

  it("finishes a run when a different map starts", () => {
    const runs = feed(
      zone(0, "MapAugury", 1992657014),
      zone(2, "HideoutLimestone", 1, 65),
      zone(6, "MapSpring_", 3195294041, 80),
    );

    expect(runs.map((run) => [run.areaId, run.finished])).toEqual([
      ["MapAugury", true],
      ["MapSpring_", false],
    ]);
  });

  it("treats the same map with a new seed as a new run", () => {
    const runs = feed(
      zone(0, "MapAugury", 2826756982, 80),
      zone(1, "HideoutLimestone", 1, 65),
      zone(2, "MapAugury", 4258805958),
    );

    expect(runs).toHaveLength(2);
  });

  it("counts deaths in the map but not in the hideout", () => {
    const [run] = feed(
      zone(0, "MapMarrow", 2909389944, 80),
      death(1),
      zone(2, "HideoutLimestone", 1, 65),
      death(3),
    );

    expect(run.deaths).toBe(1);
  });

  it("tags the run with the last character that levelled up", () => {
    const [run] = feed(
      levelUp(0, "Shadow"),
      zone(1, "MapMarrow", 2909389944, 80),
    );

    expect(run.character).toBe("Shadow");
  });

  it("stops the clock at the last log line when the game restarts mid-map", () => {
    const [run] = feed(
      zone(0, "MapRiverhold", 433559990, 80),
      death(4),
      gameStart(30),
      zone(31, "HideoutLimestone", 1, 65),
    );

    expect(run.activeMs).toBe(4 * MINUTE);
  });

  it("starts over when the log is replayed from the beginning", () => {
    feed(zone(10, "MapMarrow", 2909389944, 80));

    const runs = feed(zone(0, "MapAugury", 118237127, 80));

    expect(runs.find((run) => run.areaId === "MapAugury")?.entries).toBe(1);
    expect(runs.find((run) => run.areaId === "MapMarrow")?.finished).toBe(
      false,
    );
  });

  describe("waystones", () => {
    const tier15: Waystone = {
      name: "Waystone (Tier 15)",
      tier: 15,
      monsterLevel: 79,
      rarity: "Rare",
      isCorrupted: false,
      modifiers: [{ matcher: "#% more Monster Life", roll: 20 }],
    };

    it("attaches the waystone checked before the map to that run", () => {
      recorder.rememberCheckedWaystone(tier15, START - MINUTE);

      const [run] = feed(zone(0, "MapSwampTower", 2220311282, 79));

      expect(run.waystone).toEqual(tier15);
    });

    it("ignores a waystone whose monster level does not match the map", () => {
      recorder.rememberCheckedWaystone(tier15, START - MINUTE);

      const [run] = feed(zone(0, "MapSwampTower", 2220311282, 80));

      expect(run.waystone).toBeUndefined();
    });

    it("ignores a waystone checked more than 30 minutes before", () => {
      recorder.rememberCheckedWaystone(tier15, START - 31 * MINUTE);

      const [run] = feed(zone(0, "MapSwampTower", 2220311282, 79));

      expect(run.waystone).toBeUndefined();
    });

    it("does not attach to older runs replayed from the log", () => {
      recorder.rememberCheckedWaystone(tier15, START + 60 * MINUTE);

      const [run] = feed(zone(0, "MapSwampTower", 2220311282, 79));

      expect(run.waystone).toBeUndefined();
    });

    it("uses each checked waystone for one run only", () => {
      recorder.rememberCheckedWaystone(tier15, START - MINUTE);

      const runs = feed(
        zone(0, "MapSwampTower", 2220311282, 79),
        zone(5, "HideoutLimestone", 1, 65),
        zone(6, "MapAugury", 118237127, 79),
      );

      expect(runs.map((run) => run.waystone?.tier)).toEqual([15, undefined]);
    });
  });

  describe("loot", () => {
    const exalts: LootItem = {
      name: "Exalted Orb",
      stackSize: 3,
      divineValue: 0.01,
      currency: { abbrev: "ex", perDivine: 100 },
      addedAt: START + 5 * MINUTE,
    };

    it("adds loot to the run you are in", () => {
      feed(zone(0, "MapSwampTower", 2220311282));

      const run = recorder.addLoot(exalts);

      expect(run?.loot).toEqual([exalts]);
    });

    it("adds loot to the last run after you return to the hideout", () => {
      feed(
        zone(0, "MapSwampTower", 2220311282),
        zone(5, "HideoutLimestone", 1, 65),
      );

      expect(recorder.addLoot(exalts)?.areaId).toBe("MapSwampTower");
    });

    it("keeps adding to the same run", () => {
      feed(zone(0, "MapSwampTower", 2220311282));
      recorder.addLoot(exalts);

      const run = recorder.addLoot({ ...exalts, name: "Divine Orb" });

      expect(run?.loot?.map((item) => item.name)).toEqual([
        "Exalted Orb",
        "Divine Orb",
      ]);
    });

    it("has nowhere to put loot before any map", () => {
      expect(recorder.addLoot(exalts)).toBeNull();
    });

    it("keeps loot on the run while it continues", () => {
      feed(zone(0, "MapSwampTower", 2220311282));
      recorder.addLoot(exalts);

      const [run] = feed(zone(6, "HideoutLimestone", 1, 65));

      expect(run.loot).toEqual([exalts]);
    });
  });

  it("gives the same run the same id when replayed", () => {
    const [firstRun] = feed(zone(0, "MapMarrow", 2909389944, 80));
    recorder = new RunRecorder();
    latestRuns = new Map();

    const [replayedRun] = feed(zone(0, "MapMarrow", 2909389944, 80));

    expect(replayedRun.id).toBe(firstRun.id);
  });
});
