<template>
  <span v-if="!waystone" class="text-gray-600">{{ t(":not_checked") }}</span>
  <span v-else :title="modifierList" class="cursor-help">
    <span class="flex gap-1">
      <span>{{ t(":waystone_tier", [waystone.tier]) }}</span>
      <span :class="rarityClass">{{ waystone.rarity }}</span>
      <span v-if="waystone.isCorrupted" class="text-red-400">{{
        t(":corrupted")
      }}</span>
    </span>
    <span class="block text-sm text-gray-500">{{ details }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { Waystone } from "@ipc/types";
import { useI18nNs } from "@/web/i18n";
import { waystoneBonusSummary, waystoneModifierText } from "./map-run-format";

const props = defineProps<{
  waystone?: Waystone;
}>();

const RARITY_CLASSES: Record<string, string> = {
  Rare: "text-yellow-300",
  Magic: "text-blue-300",
};

const { t } = useI18nNs("dashboard");

const rarityClass = computed(
  () => RARITY_CLASSES[props.waystone?.rarity ?? ""] ?? "text-gray-300",
);
const details = computed(() => {
  if (!props.waystone) return "";
  const modifierCount = t(":modifier_count", [props.waystone.modifiers.length]);
  return [modifierCount, waystoneBonusSummary(props.waystone)]
    .filter((part) => part.length)
    .join(", ");
});
const modifierList = computed(
  () => props.waystone?.modifiers.map(waystoneModifierText).join("\n") ?? "",
);
</script>
