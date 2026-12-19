import { onUnmounted, shallowRef, watch } from "vue";
import type {
  IpcEventPayload,
  PobBuildStatus,
  PobItemComparison,
} from "@ipc/types";
import { Host } from "@/web/background/IPC";

type BeforeCompare =
  IpcEventPayload<"CLIENT->MAIN::pob-compare">["beforeCompare"];

export type PobComparisonState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; comparison: PobItemComparison; build: PobBuildStatus }
  | { status: "error"; error: string };

export function usePobComparison(itemText: () => string | null) {
  const state = shallowRef<PobComparisonState>({ status: "idle" });
  let currentRequestId: string | null = null;

  const subscription = Host.onEvent(
    "MAIN->CLIENT::pob-comparison",
    (response) => {
      if (response.requestId !== currentRequestId) return;
      state.value = response.ok
        ? {
            status: "done",
            comparison: response.comparison,
            build: response.build,
          }
        : { status: "error", error: response.error };
    },
  );
  onUnmounted(() => {
    subscription.abort();
  });

  function requestComparison(
    text: string | null,
    beforeCompare?: BeforeCompare,
  ) {
    if (!text) {
      currentRequestId = null;
      state.value = { status: "idle" };
      return;
    }
    currentRequestId = crypto.randomUUID();
    state.value = { status: "loading" };
    Host.sendEvent({
      name: "CLIENT->MAIN::pob-compare",
      payload: { requestId: currentRequestId, itemText: text, beforeCompare },
    });
  }

  watch(itemText, (text) => requestComparison(text), { immediate: true });

  return {
    state,
    equip: (slot: string) => {
      requestComparison(itemText(), { action: "equip", slot });
    },
    reloadBuild: () => {
      requestComparison(itemText(), { action: "reload-build" });
    },
  };
}
