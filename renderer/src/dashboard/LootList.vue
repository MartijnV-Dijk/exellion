<template>
  <ul class="min-w-0 flex-1">
    <li
      v-for="(item, index) in loot"
      :key="index"
      class="flex justify-between gap-4"
    >
      <span class="truncate">
        {{ item.name }}
        <span v-if="item.stackSize > 1" class="text-gray-500"
          >x{{ item.stackSize }}</span
        >
      </span>
      <span
        class="whitespace-nowrap tabular-nums"
        :class="item.divineValue === null ? 'text-gray-500' : 'text-yellow-300'"
      >
        {{
          item.divineValue === null
            ? t(":no_price")
            : formatDivines(lootDivines(item), item.currency)
        }}
      </span>
    </li>
  </ul>
</template>

<script setup lang="ts">
import type { LootItem } from "@ipc/types";
import { useI18nNs } from "@/web/i18n";
import { formatDivines, lootDivines } from "@/web/map-runs/loot";

defineProps<{
  loot: LootItem[];
}>();

const { t } = useI18nNs("dashboard");
</script>
