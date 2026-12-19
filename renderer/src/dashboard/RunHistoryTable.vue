<template>
  <section class="rounded bg-gray-900 p-4">
    <h2 class="mb-3 text-gray-400">{{ t(":recent_runs") }}</h2>
    <div class="overflow-x-auto">
      <table class="w-full text-left tabular-nums">
        <thead class="text-sm text-gray-500">
          <tr>
            <th class="py-1 pr-4 font-normal">{{ t(":started") }}</th>
            <th class="py-1 pr-4 font-normal">{{ t(":map") }}</th>
            <th class="py-1 pr-4 font-normal">{{ t(":area_level") }}</th>
            <th class="py-1 pr-4 font-normal">{{ t(":waystone") }}</th>
            <th class="py-1 pr-4 font-normal">{{ t(":time") }}</th>
            <th class="py-1 pr-4 font-normal">{{ t(":portals") }}</th>
            <th class="py-1 pr-4 font-normal">{{ t(":deaths") }}</th>
            <th class="py-1 font-normal">{{ t(":side_areas") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="run in runs"
            :key="run.id"
            class="border-t border-gray-800"
            :class="{ 'text-yellow-300': !run.finished }"
          >
            <td class="whitespace-nowrap py-1 pr-4 text-gray-400">
              {{ formatStartedAt(run.startedAt) }}
            </td>
            <td class="whitespace-nowrap py-1 pr-4">
              {{ mapDisplayName(run.areaId) }}
            </td>
            <td class="py-1 pr-4">{{ run.areaLevel }}</td>
            <td class="py-1 pr-4">
              <waystone-cell :waystone="run.waystone" />
            </td>
            <td class="py-1 pr-4">{{ formatDuration(run.activeMs) }}</td>
            <td class="py-1 pr-4">{{ run.entries }}</td>
            <td class="py-1 pr-4" :class="{ 'text-red-400': run.deaths > 0 }">
              {{ run.deaths }}
            </td>
            <td class="py-1 text-gray-400">
              {{ run.sideAreas.map(mapDisplayName).join(", ") }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup lang="ts">
import { DateTime } from "luxon";
import type { MapRun } from "@ipc/types";
import { useI18nNs } from "@/web/i18n";
import { formatDuration, mapDisplayName } from "./map-run-format";
import WaystoneCell from "./WaystoneCell.vue";

defineProps<{
  runs: MapRun[];
}>();

const { t } = useI18nNs("dashboard");

function formatStartedAt(startedAt: number) {
  return DateTime.fromMillis(startedAt).toFormat("d LLL HH:mm");
}
</script>
