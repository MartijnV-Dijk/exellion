import type { PobSlotComparison, PobStatChange } from "@ipc/types";

export type UpgradeVerdict =
  "upgrade" | "downgrade" | "trade-off" | "no-change";

export interface SlotSummary {
  verdict: UpgradeVerdict;
  keyChanges: PobStatChange[];
  resistanceDrops: PobStatChange[];
}

// PoB shows a different damage stat depending on the skill, and only lists stats that changed.
// The first one present is the most complete measure of damage for this build.
const DAMAGE_STATS_BY_PRIORITY = [
  "FullDPS",
  "CombinedDPS",
  "CombinedAvg",
  "WithImpaleDPS",
  "WithIgniteDPS",
  "WithPoisonDPS",
  "WithBleedDPS",
  "WithDotDPS",
  "TotalDPS",
  "AverageDamage",
];
const SURVIVAL_STAT = "TotalEHP";
const POOL_STATS = ["Life", "EnergyShield"];
const RESISTANCE_STATS = new Set([
  "FireResist",
  "ColdResist",
  "LightningResist",
  "ChaosResist",
]);
const MEANINGFUL_PERCENT = 0.5;

function firstPresent(changes: PobStatChange[], statsByPriority: string[]) {
  const changeByStat = new Map(changes.map((change) => [change.stat, change]));
  return statsByPriority
    .map((stat) => changeByStat.get(stat))
    .find((change) => change !== undefined);
}

function direction(change: PobStatChange | undefined): -1 | 0 | 1 {
  if (!change) return 0;
  if (
    change.percent !== undefined &&
    Math.abs(change.percent) < MEANINGFUL_PERCENT
  ) {
    return 0;
  }
  return change.better ? 1 : -1;
}

function verdictFor(hasGains: boolean, hasLosses: boolean): UpgradeVerdict {
  if (hasGains && hasLosses) return "trade-off";
  if (hasGains) return "upgrade";
  if (hasLosses) return "downgrade";
  return "no-change";
}

export function summariseSlot(comparison: PobSlotComparison): SlotSummary {
  const damage = firstPresent(
    comparison.minion ?? comparison.player,
    DAMAGE_STATS_BY_PRIORITY,
  );
  const survival = firstPresent(comparison.player, [SURVIVAL_STAT]);
  const pools = comparison.player.filter((change) =>
    POOL_STATS.includes(change.stat),
  );

  const directions = [direction(damage), direction(survival)];

  return {
    verdict: verdictFor(directions.includes(1), directions.includes(-1)),
    keyChanges: [damage, survival, ...pools].filter(
      (change): change is PobStatChange => change !== undefined,
    ),
    resistanceDrops: comparison.player.filter(
      (change) => RESISTANCE_STATS.has(change.stat) && change.diff < 0,
    ),
  };
}
