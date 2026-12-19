import { computed, onUnmounted, shallowRef, triggerRef } from "vue";
import type { MapRun } from "@ipc/types";
import { Host } from "@/web/background/IPC";

export function useMapRuns() {
  const runsById = shallowRef(new Map<string, MapRun>());
  const isLoaded = shallowRef(false);

  function upsert(run: MapRun) {
    runsById.value.set(run.id, run);
    triggerRef(runsById);
  }

  const subscription = Host.onEvent("MAIN->CLIENT::map-run", ({ run }) => {
    upsert(run);
  });
  onUnmounted(() => {
    subscription.abort();
  });

  async function load() {
    const response = await fetch("/map-runs");
    const storedRuns = (await response.json()) as MapRun[];
    for (const run of storedRuns) runsById.value.set(run.id, run);
    triggerRef(runsById);
    isLoaded.value = true;
  }

  const runsNewestFirst = computed(() =>
    [...runsById.value.values()].sort(
      (first, second) => second.startedAt - first.startedAt,
    ),
  );

  function importHistoryFromClientLog() {
    Host.sendEvent({ name: "CLIENT->MAIN::re-parse-log", payload: undefined });
  }

  return { runsNewestFirst, isLoaded, load, importHistoryFromClientLog };
}
