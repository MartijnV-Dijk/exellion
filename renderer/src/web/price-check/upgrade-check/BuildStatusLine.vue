<template>
  <div class="text-sm text-gray-500">
    <p>
      {{ t(":compared_with", [build.name]) }}
      <span :class="{ 'text-yellow-500': isOld }">{{
        t(":saved_ago", [savedAgo])
      }}</span>
    </p>
    <p v-if="build.equippedSinceSave.length">
      {{ t(":equipped_since_save", [equippedSummary]) }}
      <button class="underline" @click="emit('reload')">
        {{ t(":use_pob_file") }}
      </button>
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { DateTime } from "luxon";
import type { PobBuildStatus } from "@ipc/types";
import { useI18nNs } from "@/web/i18n";

const props = defineProps<{
  build: PobBuildStatus;
}>();

const emit = defineEmits<{
  (event: "reload"): void;
}>();

const OLD_AFTER_HOURS = 24;

const { t } = useI18nNs("upgrade_check");

const savedAt = computed(() => DateTime.fromMillis(props.build.savedAt));
const savedAgo = computed(() => savedAt.value.toRelative({ locale: "en" }));
const isOld = computed(
  () => DateTime.now().diff(savedAt.value, "hours").hours > OLD_AFTER_HOURS,
);
const equippedSummary = computed(() =>
  props.build.equippedSinceSave
    .map(({ itemName, slot }) => `${itemName} (${slot})`)
    .join(", "),
);
</script>
