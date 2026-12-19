<template>
  <main class="mx-auto flex max-w-6xl flex-col gap-4 p-4 text-gray-200">
    <header class="flex flex-wrap items-baseline justify-between gap-2">
      <h1 class="text-2xl">{{ t(":title") }}</h1>
      <button class="btn px-3" @click="importHistoryFromClientLog">
        {{ t(":import_history") }}
      </button>
    </header>
    <p v-if="isLoaded && !runsNewestFirst.length" class="text-gray-400">
      {{ t(":no_runs") }}
    </p>
    <template v-else>
      <run-summary :title="t(':today')" :runs="runsToday" />
      <run-summary :title="t(':all_time')" :runs="runsNewestFirst" />
      <run-history-table :runs="recentRuns" />
    </template>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted } from "vue";
import { DateTime } from "luxon";
import { useI18nNs } from "@/web/i18n";
import RunSummary from "./RunSummary.vue";
import RunHistoryTable from "./RunHistoryTable.vue";
import { useMapRuns } from "./useMapRuns";

const RECENT_RUN_COUNT = 50;

const { t } = useI18nNs("dashboard");
const { runsNewestFirst, isLoaded, load, importHistoryFromClientLog } =
  useMapRuns();

const runsToday = computed(() => {
  const startOfToday = DateTime.now().startOf("day").toMillis();
  return runsNewestFirst.value.filter((run) => run.startedAt >= startOfToday);
});
const recentRuns = computed(() =>
  runsNewestFirst.value.slice(0, RECENT_RUN_COUNT),
);

onMounted(load);
</script>

<style lang="postcss">
@import url("@fortawesome/fontawesome-free/css/all.min.css");
@import url("../assets/font.css");
@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  @apply bg-gray-800;
}

.btn {
  @apply rounded bg-gray-700 hover:bg-gray-600;
}
</style>
