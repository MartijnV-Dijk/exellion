<template>
  <div class="pointer-events-none absolute inset-0">
    <div
      v-for="tag in tags"
      :key="tag.id"
      role="note"
      :aria-label="tag.name"
      class="absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded px-1.5 py-0.5 text-sm font-semibold tabular-nums shadow-lg"
      :class="TIER_CLASSES[tiers.get(tag.id) ?? 'normal']"
      :style="{ left: `${tag.x}px`, top: `${tag.y - CURSOR_GAP_PX}px` }"
    >
      <i v-if="tiers.get(tag.id) === 'best'" class="fas fa-crown mr-1" />
      {{
        tag.divines === null
          ? t(":no_price")
          : formatDivines(tag.divines, tag.currency)
      }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18nNs } from "@/web/i18n";
import { formatDivines } from "@/web/map-runs/loot";
import { usePriceTags, type PriceTagTier } from "./usePriceTags";

const CURSOR_GAP_PX = 6;

const TIER_CLASSES: Record<PriceTagTier, string> = {
  best: "bg-yellow-400 text-gray-900 ring-2 ring-yellow-200",
  high: "bg-yellow-700 text-gray-100",
  normal: "bg-gray-800 text-gray-200",
  unpriced: "bg-gray-900 text-gray-500",
};

const { t } = useI18nNs("price_tags");
const { tags, tiers } = usePriceTags();
</script>
