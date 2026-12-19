import { onUnmounted, shallowRef, watch } from "vue";
import type { PobItemComparison } from "@ipc/types";
import { Host } from "@/web/background/IPC";

export type PobComparisonState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; comparison: PobItemComparison }
  | { status: "error"; error: string };

export function usePobComparison(itemText: () => string | null) {
  const state = shallowRef<PobComparisonState>({ status: "idle" });
  let currentRequestId: string | null = null;

  const subscription = Host.onEvent(
    "MAIN->CLIENT::pob-comparison",
    (response) => {
      if (response.requestId !== currentRequestId) return;
      state.value = response.ok
        ? { status: "done", comparison: response.comparison }
        : { status: "error", error: response.error };
    },
  );
  onUnmounted(() => {
    subscription.abort();
  });

  watch(
    itemText,
    (text) => {
      if (!text) {
        currentRequestId = null;
        state.value = { status: "idle" };
        return;
      }
      currentRequestId = crypto.randomUUID();
      state.value = { status: "loading" };
      Host.sendEvent({
        name: "CLIENT->MAIN::pob-compare",
        payload: { requestId: currentRequestId, itemText: text },
      });
    },
    { immediate: true },
  );

  return { state };
}
