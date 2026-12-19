import type { Waystone, WaystoneModifier } from "@ipc/types";

export function mapDisplayName(areaId: string) {
  return areaId
    .replace(/^Map/, "")
    .replace(/_+$/, "")
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2");
}

export function waystoneModifierText({ matcher, roll }: WaystoneModifier) {
  return roll === undefined ? matcher : matcher.replace("#", String(roll));
}

export function waystoneBonusSummary(waystone: Waystone) {
  const bonuses: Array<[number | undefined, string]> = [
    [waystone.itemRarity, "rarity"],
    [waystone.packSize, "pack size"],
    [waystone.monsterRarity, "monster rarity"],
    [waystone.dropChance, "waystones"],
  ];
  return bonuses
    .filter(([value]) => value)
    .map(([value, label]) => `+${value}% ${label}`)
    .join(", ");
}

export function formatDuration(milliseconds: number) {
  const totalSeconds = Math.round(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const paddedSeconds = String(seconds).padStart(2, "0");
  if (hours) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${paddedSeconds}`;
  }
  return `${minutes}:${paddedSeconds}`;
}
