import { onUnmounted } from "vue";
import { Host } from "@/web/background/IPC";
import { useI18nNs } from "@/web/i18n";
import { useClientLog } from "@/web/client-log/client-log";
import { useItemPricing } from "@/web/background/useItemPricing";
import { ADD_LOOT_TARGET } from "@/web/item-targets";
import { mapDisplayName } from "./map-names";
import { formatDivines, lootDivines, lootItemFrom } from "./loot";
import { useLootToast } from "./useLootToast";

export function useLootCapture() {
  const { t } = useI18nNs("loot");
  const { addLoot } = useClientLog();
  const { show } = useLootToast();
  const { priceCopiedItem } = useItemPricing();

  async function captureLoot(clipboard: string) {
    const priced = await priceCopiedItem(clipboard);
    if (!priced) {
      show({ text: t(":unreadable"), isWarning: true });
      return;
    }
    const loot = lootItemFrom(
      priced.item,
      priced.divineValuePerUnit,
      priced.currency,
      Date.now(),
    );

    const run = addLoot(loot);
    if (!run) {
      show({ text: t(":no_run"), isWarning: true });
      return;
    }
    const itemText =
      loot.stackSize > 1 ? `${loot.name} x${loot.stackSize}` : loot.name;
    const value =
      loot.divineValue === null
        ? t(":no_price")
        : formatDivines(lootDivines(loot), loot.currency);
    show({
      text: t(":added", [itemText, mapDisplayName(run.areaId), value]),
      isWarning: loot.divineValue === null,
    });
  }

  const subscription = Host.onEvent(
    "MAIN->CLIENT::item-text",
    ({ target, clipboard }) => {
      if (target === ADD_LOOT_TARGET) captureLoot(clipboard);
    },
  );
  onUnmounted(() => {
    subscription.abort();
  });
}
