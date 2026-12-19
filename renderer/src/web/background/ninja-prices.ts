export interface NinjaCategory {
  type: string;
  endpoint: "exchange" | "stash";
  sitePath: string;
}

export const NINJA_CATEGORIES: NinjaCategory[] = [
  { type: "Currency", endpoint: "exchange", sitePath: "currency" },
  { type: "Fragments", endpoint: "exchange", sitePath: "fragments" },
  { type: "Abyss", endpoint: "exchange", sitePath: "abyssal-bones" },
  { type: "UncutGems", endpoint: "exchange", sitePath: "uncut-gems" },
  {
    type: "LineageSupportGems",
    endpoint: "exchange",
    sitePath: "lineage-support-gems",
  },
  { type: "Essences", endpoint: "exchange", sitePath: "essences" },
  { type: "SoulCores", endpoint: "exchange", sitePath: "soul-cores" },
  { type: "Idols", endpoint: "exchange", sitePath: "idols" },
  { type: "Runes", endpoint: "exchange", sitePath: "runes" },
  { type: "Ritual", endpoint: "exchange", sitePath: "omens" },
  { type: "Expedition", endpoint: "exchange", sitePath: "expedition" },
  { type: "Delirium", endpoint: "exchange", sitePath: "liquid-emotions" },
  { type: "Breach", endpoint: "exchange", sitePath: "breach-catalyst" },
  { type: "Verisium", endpoint: "exchange", sitePath: "verisium" },
  {
    type: "Forgemarks",
    endpoint: "exchange",
    sitePath: "forgemarks-and-bloodmarks",
  },
  { type: "UniqueWeapons", endpoint: "stash", sitePath: "unique-weapons" },
  { type: "UniqueArmours", endpoint: "stash", sitePath: "unique-armours" },
  {
    type: "UniqueAccessories",
    endpoint: "stash",
    sitePath: "unique-accessories",
  },
  { type: "UniqueFlasks", endpoint: "stash", sitePath: "unique-flasks" },
  { type: "UniqueCharms", endpoint: "stash", sitePath: "unique-charms" },
  { type: "UniqueJewels", endpoint: "stash", sitePath: "unique-jewels" },
  { type: "UniqueSanctumRelics", endpoint: "stash", sitePath: "unique-relics" },
  { type: "UniqueTablets", endpoint: "stash", sitePath: "unique-tablets" },
  {
    type: "PrecursorTablets",
    endpoint: "stash",
    sitePath: "precursor-tablets",
  },
];

export const NINJA_LEAGUES_URL = "poe.ninja/poe2/api/economy/leagues";

interface Sparkline {
  totalChange: number;
  data: Array<number | null>;
}

export interface ExchangeOverview {
  core: { rates: Record<string, number>; primary: string };
  lines: Array<{
    id: string;
    primaryValue: number;
    volumePrimaryValue: number;
    maxVolumeCurrency: string;
    maxVolumeRate: number;
    sparkline: Sparkline;
  }>;
  items: Array<{ id: string; name: string; detailsId: string }>;
}

export interface StashOverview {
  lines: Array<{
    name: string;
    baseType: string;
    variant?: string;
    detailsId: string;
    primaryValue: number;
    sparkLine: Sparkline;
  }>;
}

export type LoadedOverview =
  | (NinjaCategory & { endpoint: "exchange"; overview: ExchangeOverview })
  | (NinjaCategory & { endpoint: "stash"; overview: StashOverview });

interface PriceBase {
  name: string;
  variant?: string;
  primaryValue: number;
  detailsId: string;
  sparkline: Sparkline;
  url: string;
}

export type NinjaPrice =
  | (PriceBase & {
      cx: true;
      volumePrimaryValue: number;
      maxVolumeCurrency: string;
      maxVolumeRate: number;
    })
  | (PriceBase & { cx: false });

export type PriceIndex = Map<string, NinjaPrice>;

export function overviewUrl(category: NinjaCategory, league: string) {
  const path =
    category.endpoint === "exchange"
      ? "exchange/current/overview"
      : "stash/current/item/overview";
  return `poe.ninja/poe2/api/economy/${path}?league=${encodeURIComponent(league)}&type=${category.type}`;
}

function priceKey(name: string, variant?: string) {
  return `${name}|${variant ?? ""}`;
}

function addOnce(index: PriceIndex, key: string, price: NinjaPrice) {
  if (!index.has(key)) index.set(key, price);
}

export function buildPriceIndex(
  overviews: LoadedOverview[],
  siteLeague: string,
): PriceIndex {
  const index: PriceIndex = new Map();
  for (const loaded of overviews) {
    const siteUrl = `https://poe.ninja/poe2/economy/${siteLeague}/${loaded.sitePath}`;
    if (loaded.endpoint === "exchange") {
      const itemById = new Map(
        loaded.overview.items.map((item) => [item.id, item]),
      );
      for (const line of loaded.overview.lines) {
        const item = itemById.get(line.id);
        if (!item) continue;
        addOnce(index, priceKey(item.name), {
          name: item.name,
          primaryValue: line.primaryValue,
          detailsId: item.detailsId,
          sparkline: line.sparkline,
          volumePrimaryValue: line.volumePrimaryValue,
          maxVolumeCurrency: line.maxVolumeCurrency,
          maxVolumeRate: line.maxVolumeRate,
          cx: true,
          url: `${siteUrl}/${item.detailsId}`,
        });
      }
    } else {
      for (const line of loaded.overview.lines) {
        const price: NinjaPrice = {
          name: line.name,
          variant: line.variant ?? line.baseType,
          primaryValue: line.primaryValue,
          detailsId: line.detailsId,
          sparkline: line.sparkLine,
          cx: false,
          url: `${siteUrl}/${line.detailsId}`,
        };
        if (line.variant)
          addOnce(index, priceKey(line.name, line.variant), price);
        addOnce(index, priceKey(line.name, line.baseType), price);
        addOnce(index, priceKey(line.name), price);
      }
    }
  }
  return index;
}

export function findPrice(
  index: PriceIndex,
  query: { name: string; variant?: string },
): NinjaPrice | null {
  return (
    index.get(priceKey(query.name, query.variant)) ??
    index.get(priceKey(query.name)) ??
    null
  );
}

export function exchangeRates(overviews: LoadedOverview[]) {
  for (const loaded of overviews) {
    if (loaded.endpoint === "exchange" && loaded.type === "Currency") {
      return loaded.overview.core.rates;
    }
  }
  return undefined;
}
