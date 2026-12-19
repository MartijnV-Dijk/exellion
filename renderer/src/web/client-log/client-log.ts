import { createGlobalState } from "@vueuse/core";
import { readonly, shallowRef } from "vue";
import { Host } from "@/web/background/IPC";
import type { ClientLogEvent, LootItem, MapRun, Waystone } from "@ipc/types";
import {
  ClientLogInfoType,
  getClientLogParseVersion,
  parseClientLogText,
} from "./client-log-parser";
import { RunRecorder } from "@/web/map-runs/run-recorder";

const LogRegex =
  /^(?<datetime>\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}) (?<millis>\d+) (?<source>[a-f0-9]+) \[\S+ \S+ \S+\] (?<text>.*)$/;

export const useClientLog = createGlobalState(() => {
  const areaLevel = shallowRef<number>(1);
  const zoneName = shallowRef<string>("G1_1"); // default to riverbank
  const playerLevel = shallowRef<number>(1);
  const lastCharacter = shallowRef<string>("");
  const lastZoneLoadAt = shallowRef(0);
  let gameStartMillis = 0;
  let logParseVersion = 0; // UPDATE ME IF GAME LOG FORMAT CHANGES, so the default is correct for current game version

  let currentDateTime = 0;
  const runRecorder = new RunRecorder();

  function handleLine(line: string) {
    const wholeLineMatch = line.match(LogRegex);
    if (!wholeLineMatch) return;
    const { text, datetime, millis } = wholeLineMatch.groups!;
    const millisNum = Number.parseInt(millis, 10);

    const data = parseClientLogText(text, datetime, millisNum, logParseVersion);
    updateRefsFromData(data);
    for (const run of runRecorder.handle(data)) {
      Host.sendEvent({ name: "CLIENT->MAIN::map-run", payload: { run } });
    }
    if (data.ts < currentDateTime) {
      console.warn(`time just went backwards: ${data.ts} < ${currentDateTime}`);
    }
    currentDateTime = data.ts;

    if (data.type !== ClientLogInfoType.Log) {
      // skip everything we dont care about
      Host.sendEvent({
        name: "CLIENT->MAIN::write-data",
        payload: {
          action: "client-log-event",
          data,
          close: false,
        },
      });
    }
  }

  function updateRefsFromData(data: ClientLogEvent) {
    if (data.type === ClientLogInfoType.GameStart) {
      gameStartMillis = data.ms;
    } else if (data.type === ClientLogInfoType.LoadZone) {
      lastZoneLoadAt.value = data.ts;
      // ignore town/hideout for purpose of level tracking
      if (!(data.zone.includes("town") || data.zone.includes("hideout"))) {
        if (data.zone === "g1_1") {
          // can only be on riverbank if new character
          playerLevel.value = 1;
        }

        areaLevel.value = data.areaLevel;
        zoneName.value = data.zone;
      }
    } else if (data.type === ClientLogInfoType.LevelUp) {
      playerLevel.value = data.level;
      lastCharacter.value = data.charName;
    } else if (data.type === ClientLogInfoType.GameVersion) {
      logParseVersion = getClientLogParseVersion(data.version);
    }

    if (data.ms < gameStartMillis) {
      console.warn("Millis rolled over");
    }
  }

  function setPlayerLevel(level: number | "") {
    if (level === "") {
      return;
    }
    playerLevel.value = level;
  }

  function testOnlyResetGameMillis() {
    gameStartMillis = 0;
  }

  function rememberCheckedWaystone(waystone: Waystone) {
    runRecorder.rememberCheckedWaystone(waystone, Date.now());
  }

  function addLoot(loot: LootItem): MapRun | null {
    const run = runRecorder.addLoot(loot);
    if (run)
      Host.sendEvent({ name: "CLIENT->MAIN::map-run", payload: { run } });
    return run;
  }

  return {
    handleLine,
    rememberCheckedWaystone,
    addLoot,
    playerLevel: readonly(playerLevel),
    areaLevel: readonly(areaLevel),
    zoneName: readonly(zoneName),
    lastZoneLoadAt: readonly(lastZoneLoadAt),
    setPlayerLevel,
    testOnlyResetGameMillis,
  };
});
