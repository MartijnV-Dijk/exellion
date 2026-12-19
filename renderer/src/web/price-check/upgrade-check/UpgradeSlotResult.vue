<template>
  <div class="flex flex-col gap-1">
    <div class="flex items-center justify-between gap-2">
      <span class="truncate">
        {{ comparison.label }}
        <span class="text-gray-500">{{
          t(":replacing", [comparison.replacing ?? t(":empty_slot")])
        }}</span>
      </span>
      <span
        class="whitespace-nowrap rounded px-2 text-sm"
        :class="verdictClasses[summary.verdict]"
        >{{ t(`:verdict_${summary.verdict}`) }}</span
      >
    </div>
    <ul v-if="summary.keyChanges.length">
      <stat-change-row
        v-for="change in summary.keyChanges"
        :key="change.stat"
        :change="change"
      />
    </ul>
    <p
      v-for="drop in summary.resistanceDrops"
      :key="drop.stat"
      class="text-red-400"
    >
      <i class="fas fa-exclamation-triangle" />
      {{ t(":resistance_drop", [drop.label, drop.after]) }}
    </p>
    <div v-if="changeCount" class="flex justify-between text-sm text-gray-400">
      <button class="underline" @click="showAllChanges = !showAllChanges">
        {{
          showAllChanges
            ? t(":hide_changes")
            : t(":show_changes", [changeCount])
        }}
      </button>
      <button class="underline" @click="emit('equip', comparison.slot)">
        {{ t(":equipped_this") }}
      </button>
    </div>
    <div v-show="showAllChanges" class="rounded bg-gray-800 px-2 py-1">
      <ul>
        <stat-change-row
          v-for="change in comparison.player"
          :key="change.stat"
          :change="change"
        />
      </ul>
      <template v-if="comparison.minion?.length">
        <div class="mt-1 text-gray-500">{{ t(":minion") }}</div>
        <ul>
          <stat-change-row
            v-for="change in comparison.minion"
            :key="change.stat"
            :change="change"
          />
        </ul>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef } from "vue";
import type { PobSlotComparison } from "@ipc/types";
import { useI18nNs } from "@/web/i18n";
import StatChangeRow from "./StatChangeRow.vue";
import { summariseSlot, type UpgradeVerdict } from "./upgrade-verdict";

const props = defineProps<{
  comparison: PobSlotComparison;
}>();

const emit = defineEmits<{
  (event: "equip", slot: string): void;
}>();

const { t } = useI18nNs("upgrade_check");

const verdictClasses: Record<UpgradeVerdict, string> = {
  "upgrade": "bg-green-700 text-gray-100",
  "downgrade": "bg-red-700 text-gray-100",
  "trade-off": "bg-yellow-600 text-gray-900",
  "no-change": "bg-gray-700 text-gray-300",
};

const summary = computed(() => summariseSlot(props.comparison));
const changeCount = computed(
  () => props.comparison.player.length + (props.comparison.minion?.length ?? 0),
);
const showAllChanges = shallowRef(false);
</script>
