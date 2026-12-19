<template>
  <section
    v-if="isEquippable"
    class="mx-4 mt-4 flex flex-col gap-2 rounded bg-gray-900 p-2"
  >
    <h2 class="text-gray-400">{{ t(":title") }}</h2>
    <p v-if="!buildPath" class="text-gray-500">{{ t(":no_build") }}</p>
    <p v-else-if="state.status === 'loading'" class="text-gray-400">
      <i class="fas fa-dna fa-spin" /> {{ t(":checking") }}
    </p>
    <p v-else-if="state.status === 'error'" class="text-red-400">
      {{ state.error }}
    </p>
    <template v-else-if="state.status === 'done'">
      <build-status-line :build="state.build" @reload="reloadBuild" />
      <p v-if="!state.comparison.slots.length" class="text-gray-500">
        {{ t(":no_slots") }}
      </p>
      <upgrade-slot-result
        v-for="slotComparison in state.comparison.slots"
        :key="slotComparison.slot"
        :comparison="slotComparison"
        @equip="equip"
      />
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { AppConfig } from "@/web/Config";
import { useI18nNs } from "@/web/i18n";
import { ItemCategory, type ParsedItem } from "@/parser";
import { ACCESSORY, ARMOUR, WEAPON } from "@/parser/meta";
import BuildStatusLine from "./BuildStatusLine.vue";
import UpgradeSlotResult from "./UpgradeSlotResult.vue";
import { usePobComparison } from "./usePobComparison";

const props = defineProps<{
  item: ParsedItem;
}>();

const EQUIPPABLE = new Set([
  ...WEAPON,
  ...ARMOUR,
  ...ACCESSORY,
  ItemCategory.Quiver,
  ItemCategory.Flask,
  ItemCategory.Charm,
]);

const { t } = useI18nNs("upgrade_check");

const buildPath = computed(() => AppConfig().pobBuildPath);
const isEquippable = computed(
  () =>
    props.item.category !== undefined &&
    EQUIPPABLE.has(props.item.category) &&
    !props.item.isUnidentified,
);

const { state, equip, reloadBuild } = usePobComparison(() =>
  buildPath.value && isEquippable.value ? props.item.rawText : null,
);
</script>
