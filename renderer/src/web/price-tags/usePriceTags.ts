import { computed, shallowRef } from "vue";
import { createGlobalState } from "@vueuse/core";
import type { LootItem } from "@ipc/types";

export interface PriceTag {
  id: number;
  x: number;
  y: number;
  name: string;
  divines: number | null;
  currency: LootItem["currency"];
}

export type PriceTagTier = "best" | "high" | "normal" | "unpriced";

const SAME_ITEM_DISTANCE_PX = 24;
const HIGH_SHARE_OF_BEST = 0.25;
const CLEAR_WHEN_IDLE_MS = 5 * 60_000;

export function tierByTagId(tags: PriceTag[]): Map<number, PriceTagTier> {
  const best = Math.max(0, ...tags.map((tag) => tag.divines ?? 0));
  return new Map(
    tags.map((tag) => {
      if (tag.divines === null) return [tag.id, "unpriced"];
      if (best === 0) return [tag.id, "normal"];
      if (tag.divines === best) return [tag.id, "best"];
      if (tag.divines >= best * HIGH_SHARE_OF_BEST) return [tag.id, "high"];
      return [tag.id, "normal"];
    }),
  );
}

export const usePriceTags = createGlobalState(() => {
  const tags = shallowRef<PriceTag[]>([]);
  const tiers = computed(() => tierByTagId(tags.value));
  let nextId = 1;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;

  function clear() {
    clearTimeout(idleTimer);
    tags.value = [];
  }

  function add(tag: Omit<PriceTag, "id">) {
    const elsewhere = tags.value.filter(
      (existing) =>
        Math.hypot(existing.x - tag.x, existing.y - tag.y) >
        SAME_ITEM_DISTANCE_PX,
    );
    tags.value = [...elsewhere, { ...tag, id: nextId++ }];
    clearTimeout(idleTimer);
    idleTimer = setTimeout(clear, CLEAR_WHEN_IDLE_MS);
  }

  return { tags, tiers, add, clear };
});
