import type { LootItem } from "@ipc/types";
import { parseClipboard, type ParsedItem } from "@/parser";
import { getDetailsId } from "@/web/price-check/trends/getDetailsId";
import { usePoeninja } from "./Prices";

export interface CopiedItemPrice {
  item: ParsedItem;
  divineValuePerUnit: number | null;
  currency: LootItem["currency"];
}

export function useItemPricing() {
  const { findPriceByQuery, loadPricesForUse, xchgRate, xchgRateCurrency } =
    usePoeninja();

  async function priceCopiedItem(
    clipboard: string,
  ): Promise<CopiedItemPrice | null> {
    const parsed = parseClipboard(clipboard);
    if (parsed.isErr()) return null;
    await loadPricesForUse();
    const item = parsed.value;
    const detailsId = getDetailsId(item);
    const price = detailsId ? findPriceByQuery(detailsId) : null;
    return {
      item,
      divineValuePerUnit: price?.primaryValue ?? null,
      currency:
        xchgRate.value && xchgRateCurrency.value
          ? { abbrev: xchgRateCurrency.value.abbrev, perDivine: xchgRate.value }
          : null,
    };
  }

  return { priceCopiedItem };
}
