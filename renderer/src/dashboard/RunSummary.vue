<template>
  <section class="rounded bg-gray-900 p-4">
    <h2 class="mb-3 text-gray-400">{{ title }}</h2>
    <dl class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      <div v-for="stat in stats" :key="stat.label">
        <dt class="text-sm text-gray-500">{{ stat.label }}</dt>
        <dd class="text-2xl tabular-nums text-gray-100">{{ stat.value }}</dd>
      </div>
    </dl>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { MapRun } from "@ipc/types";
import { useI18nNs } from "@/web/i18n";
import {
  formatDivines,
  latestLootCurrency,
  lootDivinesPerHour,
  runLootDivines,
} from "@/web/map-runs/loot";
import { formatDuration } from "./map-run-format";

const props = defineProps<{
  title: string;
  runs: MapRun[];
}>();

const { t } = useI18nNs("dashboard");

const stats = computed(() => {
  const { runs } = props;
  const totalActiveMs = runs.reduce((sum, run) => sum + run.activeMs, 0);
  const deaths = runs.reduce((sum, run) => sum + run.deaths, 0);
  const averageMs = runs.length ? totalActiveMs / runs.length : 0;
  const currency = latestLootCurrency(runs);
  const lootTotal = runs.reduce((sum, run) => sum + runLootDivines(run), 0);
  const perHour = lootDivinesPerHour(runs);
  return [
    { label: t(":maps_run"), value: runs.length },
    { label: t(":time_in_maps"), value: formatDuration(totalActiveMs) },
    { label: t(":average_run"), value: formatDuration(averageMs) },
    { label: t(":deaths"), value: deaths },
    {
      label: t(":loot_value"),
      value: perHour === null ? "–" : formatDivines(lootTotal, currency),
    },
    {
      label: t(":loot_per_hour"),
      value: perHour === null ? "–" : formatDivines(perHour, currency),
    },
  ];
});
</script>
