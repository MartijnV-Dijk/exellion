<template>
  <section class="rounded bg-gray-900 p-4">
    <h2 class="mb-3 text-gray-400">{{ title }}</h2>
    <dl class="grid grid-cols-2 gap-4 sm:grid-cols-4">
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
import { formatDuration } from "./map-run-format";

const props = defineProps<{
  title: string;
  runs: MapRun[];
}>();

const { t } = useI18nNs("dashboard");

const stats = computed(() => {
  const totalActiveMs = props.runs.reduce((sum, run) => sum + run.activeMs, 0);
  const deaths = props.runs.reduce((sum, run) => sum + run.deaths, 0);
  const averageMs = props.runs.length ? totalActiveMs / props.runs.length : 0;
  return [
    { label: t(":maps_run"), value: props.runs.length },
    { label: t(":time_in_maps"), value: formatDuration(totalActiveMs) },
    { label: t(":average_run"), value: formatDuration(averageMs) },
    { label: t(":deaths"), value: deaths },
  ];
});
</script>
