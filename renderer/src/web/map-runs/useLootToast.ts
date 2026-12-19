import { shallowRef } from "vue";
import { createGlobalState } from "@vueuse/core";

export interface LootToastMessage {
  text: string;
  isWarning: boolean;
}

const VISIBLE_FOR_MS = 3000;

export const useLootToast = createGlobalState(() => {
  const message = shallowRef<LootToastMessage | null>(null);
  let hideTimer: ReturnType<typeof setTimeout> | undefined;

  function show(next: LootToastMessage) {
    message.value = next;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      message.value = null;
    }, VISIBLE_FOR_MS);
  }

  return { message, show };
});
