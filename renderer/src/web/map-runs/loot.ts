import type { LootItem, MapRun } from "@ipc/types";
import type { ParsedItem } from "@/parser";

export type LootCurrency = LootItem["currency"];

export function lootItemFrom(
  item: ParsedItem,
  divineValuePerUnit: number | null,
  currency: LootCurrency,
  addedAt: number,
): LootItem {
  return {
    name: item.info.name,
    stackSize: item.stackSize?.value ?? 1,
    divineValue: divineValuePerUnit,
    currency,
    addedAt,
  };
}

export function lootDivines(loot: LootItem): number {
  return (loot.divineValue ?? 0) * loot.stackSize;
}

export function runLootDivines(run: MapRun): number {
  return (run.loot ?? []).reduce((sum, loot) => sum + lootDivines(loot), 0);
}

export function latestLootCurrency(runs: MapRun[]): LootCurrency {
  let latest: LootItem | undefined;
  for (const run of runs) {
    for (const loot of run.loot ?? []) {
      if (loot.currency && (!latest || loot.addedAt > latest.addedAt)) {
        latest = loot;
      }
    }
  }
  return latest?.currency ?? null;
}

const HOUR_MS = 3_600_000;

export function lootDivinesPerHour(runs: MapRun[]): number | null {
  const runsWithLoot = runs.filter((run) => run.loot?.length);
  const activeMs = runsWithLoot.reduce((sum, run) => sum + run.activeMs, 0);
  if (!activeMs) return null;
  const divines = runsWithLoot.reduce(
    (sum, run) => sum + runLootDivines(run),
    0,
  );
  return (divines / activeMs) * HOUR_MS;
}

export function formatDivines(divines: number, currency: LootCurrency) {
  if (!currency || divines >= 1) {
    return `${divines.toFixed(2)} div`;
  }
  const coreValue = divines * currency.perDivine;
  return `${coreValue.toFixed(coreValue >= 10 ? 0 : 1)} ${currency.abbrev}`;
}
