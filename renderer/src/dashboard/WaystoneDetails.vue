<template>
  <div class="flex flex-wrap gap-x-8 gap-y-2 py-2 pl-4">
    <dl class="grid grid-cols-[auto_auto] gap-x-4 text-sm">
      <template v-for="stat in stats" :key="stat.label">
        <dt class="text-gray-500">{{ stat.label }}</dt>
        <dd class="tabular-nums">{{ stat.value }}</dd>
      </template>
    </dl>
    <ul v-if="waystone.modifiers.length" class="min-w-0 flex-1">
      <li
        v-for="(modifier, index) in waystone.modifiers"
        :key="index"
        class="text-blue-200"
      >
        {{ waystoneModifierText(modifier) }}
      </li>
    </ul>
    <p v-else class="text-gray-500">{{ t(":no_modifiers") }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { Waystone } from "@ipc/types";
import { useI18nNs } from "@/web/i18n";
import { waystoneModifierText } from "./map-run-format";

const props = defineProps<{
  waystone: Waystone;
}>();

const { t } = useI18nNs("dashboard");

const asBonus = (value: number) => `+${value}%`;

const stats = computed(() => {
  const { waystone } = props;
  return [
    {
      label: t(":monster_level"),
      value: waystone.monsterLevel,
      format: String,
    },
    { label: t(":item_rarity"), value: waystone.itemRarity, format: asBonus },
    { label: t(":pack_size"), value: waystone.packSize, format: asBonus },
    {
      label: t(":monster_rarity"),
      value: waystone.monsterRarity,
      format: asBonus,
    },
    {
      label: t(":waystone_drop_chance"),
      value: waystone.dropChance,
      format: asBonus,
    },
    { label: t(":revives"), value: waystone.revives, format: String },
  ].flatMap(({ label, value, format }) =>
    value === undefined ? [] : [{ label, value: format(value) }],
  );
});
</script>
