import type { Waystone } from "@ipc/types";
import { ItemCategory, ItemRarity, type ParsedItem } from "@/parser";
import { prepareMapStats } from "@/web/map-check/prepare-map-stats";

export function waystoneFromItem(item: ParsedItem): Waystone | null {
  const isWaystone =
    item.category === ItemCategory.Map && item.rarity !== ItemRarity.Unique;
  if (
    !isWaystone ||
    item.mapTier === undefined ||
    item.mapMonsterLevel === undefined
  ) {
    return null;
  }
  return {
    name: item.info.name,
    tier: item.mapTier,
    monsterLevel: item.mapMonsterLevel,
    rarity: item.rarity ?? ItemRarity.Normal,
    isCorrupted: item.isCorrupted !== undefined,
    itemRarity: item.mapItemRarity,
    packSize: item.mapPackSize,
    monsterRarity: item.mapMonsterRarity,
    dropChance: item.mapDropChance,
    revives: item.mapRevives,
    modifiers: prepareMapStats(item).map(({ matcher, roll }) => ({
      matcher,
      roll,
    })),
  };
}
