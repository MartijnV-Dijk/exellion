import { onUnmounted } from "vue";
import { Host } from "@/web/background/IPC";
import { parseClipboard } from "@/parser";
import { useI18nNs } from "@/web/i18n";
import { useClientLog } from "@/web/client-log/client-log";
import { usePoeninja } from "@/web/background/Prices";
import { getDetailsId } from "@/web/price-check/trends/getDetailsId";
import { mapDisplayName } from "./map-names";
import { formatDivines, lootDivines, lootItemFrom } from "./loot";
import { useLootToast } from "./useLootToast";
import { ADD_LOOT_TARGET } from "./loot-target";

export function useLootCapture() {
  const { t } = useI18nNs("loot");
  const { addLoot } = useClientLog();
  const { show } = useLootToast();
  const { findPriceByQuery, loadPricesForUse, xchgRate, xchgRateCurrency } =
    usePoeninja();

  async function captureLoot(clipboard: string) {
    const parsed = parseClipboard(clipboard);
    if (parsed.isErr()) {
      show({ text: t(":unreadable"), isWarning: true });
      return;
    }
    await loadPricesForUse();
    const item = parsed.value;
    const detailsId = getDetailsId(item);
    const priceEntry = detailsId ? findPriceByQuery(detailsId) : null;
    const currency =
      xchgRate.value && xchgRateCurrency.value
        ? { abbrev: xchgRateCurrency.value.abbrev, perDivine: xchgRate.value }
        : null;
    const loot = lootItemFrom(
      item,
      priceEntry?.primaryValue ?? null,
      currency,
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
