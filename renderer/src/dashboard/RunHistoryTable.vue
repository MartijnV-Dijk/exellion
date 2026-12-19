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
            <th class="py-1 pr-4 font-normal">{{ t(":loot") }}</th>
            <th class="py-1 pr-4 font-normal">{{ t(":time") }}</th>
            <th class="py-1 pr-4 font-normal">{{ t(":portals") }}</th>
            <th class="py-1 pr-4 font-normal">{{ t(":deaths") }}</th>
            <th class="py-1 font-normal">{{ t(":side_areas") }}</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="run in runs" :key="run.id">
            <tr
              class="border-t border-gray-800"
              :class="{ 'text-yellow-300': !run.finished }"
            >
              <td class="whitespace-nowrap py-1 pr-4 text-gray-400">
                <button
                  v-if="hasDetails(run)"
                  class="flex items-center gap-2"
                  :aria-expanded="expandedRunIds.has(run.id)"
                  @click="toggleDetails(run.id)"
                >
                  <i
                    class="fas fa-chevron-right text-xs transition-transform"
                    :class="{ 'rotate-90': expandedRunIds.has(run.id) }"
                  />
                  {{ formatStartedAt(run.startedAt) }}
                </button>
                <span v-else class="pl-5">{{
                  formatStartedAt(run.startedAt)
                }}</span>
              </td>
              <td class="whitespace-nowrap py-1 pr-4">
                {{ mapDisplayName(run.areaId) }}
              </td>
              <td class="py-1 pr-4">{{ run.areaLevel }}</td>
              <td class="py-1 pr-4">
                <waystone-cell :waystone="run.waystone" />
              </td>
              <td class="whitespace-nowrap py-1 pr-4">
                <template v-if="run.loot?.length">
                  <span class="text-yellow-300">{{
                    formatDivines(
                      runLootDivines(run),
                      latestLootCurrency([run]),
                    )
                  }}</span>
                  <span class="block text-sm text-gray-500">{{
                    t(":item_count", run.loot.length)
                  }}</span>
                </template>
                <span v-else class="text-gray-600">{{ t(":no_loot") }}</span>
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
            <tr v-if="expandedRunIds.has(run.id)">
              <td :colspan="COLUMN_COUNT" class="bg-gray-800">
                <div class="flex flex-wrap gap-x-8 gap-y-2 py-2 pl-4 pr-4">
                  <waystone-details
                    v-if="run.waystone"
                    :waystone="run.waystone"
                  />
                  <div v-if="run.loot?.length" class="min-w-0 flex-1">
                    <h3 class="mb-1 text-sm text-gray-500">{{ t(":loot") }}</h3>
                    <loot-list :loot="run.loot" />
                  </div>
                </div>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup lang="ts">
import { shallowRef, triggerRef } from "vue";
import { DateTime } from "luxon";
import type { MapRun } from "@ipc/types";
import { useI18nNs } from "@/web/i18n";
import { mapDisplayName } from "@/web/map-runs/map-names";
import {
  formatDivines,
  latestLootCurrency,
  runLootDivines,
} from "@/web/map-runs/loot";
import { formatDuration } from "./map-run-format";
import WaystoneCell from "./WaystoneCell.vue";
import WaystoneDetails from "./WaystoneDetails.vue";
import LootList from "./LootList.vue";

defineProps<{
  runs: MapRun[];
}>();

const COLUMN_COUNT = 9;

const { t } = useI18nNs("dashboard");

const expandedRunIds = shallowRef(new Set<string>());

function hasDetails(run: MapRun) {
  return Boolean(run.waystone ?? run.loot?.length);
}

function toggleDetails(runId: string) {
  if (!expandedRunIds.value.delete(runId)) expandedRunIds.value.add(runId);
  triggerRef(expandedRunIds);
}

function formatStartedAt(startedAt: number) {
  return DateTime.fromMillis(startedAt).toFormat("d LLL HH:mm");
}
</script>
