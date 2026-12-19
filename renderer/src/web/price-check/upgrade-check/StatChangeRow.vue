<template>
  <li class="flex justify-between gap-4">
    <span class="truncate">{{ change.label }}</span>
    <span
      class="whitespace-nowrap tabular-nums"
      :class="change.better ? 'text-green-400' : 'text-red-400'"
      :title="`${formatNumber(change.before)} → ${formatNumber(change.after)}`"
    >
      {{ formatSigned(change.diff) }}
      <span v-if="change.percent !== undefined" class="opacity-75"
        >({{ formatSigned(change.percent) }}%)</span
      >
    </span>
  </li>
</template>

<script setup lang="ts">
import type { PobStatChange } from "@ipc/types";

defineProps<{
  change: PobStatChange;
}>();

function fractionDigitsFor(value: number) {
  return Math.abs(value) >= 100 ? 0 : 1;
}

function formatNumber(value: number) {
  return value.toLocaleString("en", {
    maximumFractionDigits: fractionDigitsFor(value),
  });
}

function formatSigned(value: number) {
  return value.toLocaleString("en", {
    maximumFractionDigits: fractionDigitsFor(value),
    signDisplay: "always",
  });
}
</script>
