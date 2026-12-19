import type { MapRun } from "../../../ipc/types";

// Waystones and loot are added live and never appear in Client.txt, so a run
// rebuilt by re-importing the log must not wipe them.
export function keepAddedDetails(incoming: MapRun, stored?: MapRun): MapRun {
  return {
    ...incoming,
    waystone: incoming.waystone ?? stored?.waystone,
    loot: incoming.loot ?? stored?.loot,
  };
}
