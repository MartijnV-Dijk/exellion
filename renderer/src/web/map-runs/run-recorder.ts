import type {
  ClientLogEvent,
  LoadZoneEvent,
  LootItem,
  MapRun,
  Waystone,
} from "@ipc/types";

type Location = "map" | "side-area" | "elsewhere";

const OUTSIDE_RUN_AREA = /hideout|town|^G\d+_/i;
const WAYSTONE_MATCH_WINDOW_MS = 30 * 60_000;
const LOG_TIMESTAMP_PRECISION_MS = 1000;

export function isMapArea(areaId: string) {
  return areaId.startsWith("Map");
}

function snapshot(run: MapRun): MapRun {
  return {
    ...run,
    sideAreas: [...run.sideAreas],
    loot: run.loot && [...run.loot],
  };
}

export class RunRecorder {
  private currentRun: MapRun | null = null;
  private location: Location = "elsewhere";
  private enteredAt = 0;
  private lastEventAt = 0;
  private isAfk = false;
  private character: string | null = null;
  private checkedWaystone: { waystone: Waystone; checkedAt: number } | null =
    null;

  rememberCheckedWaystone(waystone: Waystone, checkedAt: number) {
    this.checkedWaystone = { waystone, checkedAt };
  }

  addLoot(loot: LootItem): MapRun | null {
    const run = this.currentRun;
    if (!run || run.finished) return null;
    run.loot = [...(run.loot ?? []), loot];
    return snapshot(run);
  }

  handle(event: ClientLogEvent): MapRun[] {
    if (event.ts < this.lastEventAt) {
      this.startOver();
    }
    const previousEventAt = this.lastEventAt;
    this.lastEventAt = event.ts;

    switch (event.type) {
      case "load-zone":
        return this.enterArea(event);
      case "game-start":
        return this.leaveAreaAt(previousEventAt);
      case "afk":
        return this.setAfk(event.isAfk, event.ts);
      case "level-up":
        this.character = event.charName;
        return [];
      case "player-death":
        if (!this.currentRun || this.location === "elsewhere") return [];
        this.currentRun.deaths += 1;
        return [snapshot(this.currentRun)];
      default:
        return [];
    }
  }

  private startOver() {
    this.currentRun = null;
    this.location = "elsewhere";
    this.enteredAt = 0;
    this.isAfk = false;
  }

  private isInRun() {
    return this.currentRun !== null && this.location !== "elsewhere";
  }

  private addActiveTimeUntil(leftAt: number) {
    if (!this.currentRun || !this.isInRun() || this.isAfk) return;
    this.currentRun.activeMs += Math.max(0, leftAt - this.enteredAt);
    this.currentRun.lastActiveAt = leftAt;
  }

  private setAfk(isAfk: boolean, at: number): MapRun[] {
    if (isAfk === this.isAfk) return [];
    if (isAfk) {
      this.addActiveTimeUntil(at);
    } else {
      this.enteredAt = at;
    }
    this.isAfk = isAfk;
    return this.currentRun && this.isInRun() ? [snapshot(this.currentRun)] : [];
  }

  private leaveAreaAt(leftAt: number): MapRun[] {
    if (!this.currentRun || !this.isInRun()) return [];
    this.addActiveTimeUntil(leftAt);
    this.location = "elsewhere";
    this.isAfk = false;
    return [snapshot(this.currentRun)];
  }

  private enterArea(event: LoadZoneEvent): MapRun[] {
    const wasInRun = this.isInRun();
    this.addActiveTimeUntil(event.ts);
    this.enteredAt = event.ts;
    this.isAfk = false;
    const changedRuns: MapRun[] = [];
    const run = this.currentRun;

    if (isMapArea(event.areaId)) {
      if (run && run.seed === event.seed && run.areaId === event.areaId) {
        run.entries += 1;
      } else {
        if (run) {
          run.finished = true;
          changedRuns.push(snapshot(run));
        }
        this.currentRun = this.newRun(event);
      }
      this.location = "map";
    } else if (run && wasInRun && !OUTSIDE_RUN_AREA.test(event.areaId)) {
      this.location = "side-area";
      if (!run.sideAreas.includes(event.areaId)) {
        run.sideAreas.push(event.areaId);
      }
    } else {
      this.location = "elsewhere";
    }

    if (this.currentRun) changedRuns.push(snapshot(this.currentRun));
    return changedRuns;
  }

  private takeWaystoneFor(event: LoadZoneEvent): Waystone | undefined {
    const checked = this.checkedWaystone;
    if (!checked) return undefined;
    const sinceCheck = event.ts - checked.checkedAt;
    const isRecentEnough =
      sinceCheck >= -LOG_TIMESTAMP_PRECISION_MS &&
      sinceCheck <= WAYSTONE_MATCH_WINDOW_MS;
    if (!isRecentEnough || checked.waystone.monsterLevel !== event.areaLevel) {
      return undefined;
    }
    this.checkedWaystone = null;
    return checked.waystone;
  }

  private newRun(event: LoadZoneEvent): MapRun {
    return {
      id: `${event.seed}-${event.ts}`,
      waystone: this.takeWaystoneFor(event),
      areaId: event.areaId,
      areaLevel: event.areaLevel,
      seed: event.seed,
      character: this.character,
      startedAt: event.ts,
      lastActiveAt: event.ts,
      activeMs: 0,
      entries: 1,
      deaths: 0,
      sideAreas: [],
      finished: false,
    };
  }
}
