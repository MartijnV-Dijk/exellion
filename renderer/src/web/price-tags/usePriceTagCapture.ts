import { onUnmounted, watch } from "vue";
import { Host } from "@/web/background/IPC";
import { useItemPricing } from "@/web/background/useItemPricing";
import { useClientLog } from "@/web/client-log/client-log";
import { PRICE_TAG_TARGET } from "@/web/item-targets";
import { usePriceTags } from "./usePriceTags";

export function usePriceTagCapture() {
  const { add, clear } = usePriceTags();
  const { priceCopiedItem } = useItemPricing();
  const { lastZoneLoadAt } = useClientLog();

  async function tagItem(clipboard: string, x: number, y: number) {
    const priced = await priceCopiedItem(clipboard);
    if (!priced) return;
    const stackSize = priced.item.stackSize?.value ?? 1;
    add({
      x,
      y,
      name: priced.item.info.name,
      divines:
        priced.divineValuePerUnit === null
          ? null
          : priced.divineValuePerUnit * stackSize,
      currency: priced.currency,
    });
  }

  const subscriptions = [
    Host.onEvent(
      "MAIN->CLIENT::item-text",
      ({ target, clipboard, position }) => {
        if (target !== PRICE_TAG_TARGET) return;
        tagItem(
          clipboard,
          position.x - window.screenX,
          position.y - window.screenY,
        );
      },
    ),
    Host.onEvent("MAIN->CLIENT::escape-in-game", clear),
  ];
  watch(lastZoneLoadAt, clear);
  onUnmounted(() => {
    for (const subscription of subscriptions) subscription.abort();
  });
}
