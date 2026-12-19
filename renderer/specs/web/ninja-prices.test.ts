import { describe, expect, it } from "vitest";
import {
  buildPriceIndex,
  exchangeRates,
  findPrice,
  overviewUrl,
  type ExchangeOverview,
  type LoadedOverview,
  type StashOverview,
} from "@/web/background/ninja-prices";

const sparkline = { totalChange: -26.48, data: [30.13, 61.27, -26.48] };

const currencyOverview: ExchangeOverview = {
  core: { rates: { exalted: 285.7, chaos: 19.85 }, primary: "divine" },
  lines: [
    {
      id: "alch",
      primaryValue: 0.005495,
      volumePrimaryValue: 470.2,
      maxVolumeCurrency: "chaos",
      maxVolumeRate: 9.17,
      sparkline,
    },
    {
      id: "line-without-item",
      primaryValue: 1,
      volumePrimaryValue: 1,
      maxVolumeCurrency: "chaos",
      maxVolumeRate: 1,
      sparkline,
    },
  ],
  items: [{ id: "alch", name: "Orb of Alchemy", detailsId: "orb-of-alchemy" }],
};

const uniqueFlasks: StashOverview = {
  lines: [
    {
      name: "Cradle of Blood",
      baseType: "Anemic Flask",
      detailsId: "cradle-of-blood-anemic-flask",
      primaryValue: 5.57,
      sparkLine: sparkline,
    },
  ],
};

const precursorTablets: StashOverview = {
  lines: [
    {
      name: "Delirium Tablet",
      baseType: "Delirium Tablet",
      variant: "Normal",
      detailsId: "delirium-tablet-normal",
      primaryValue: 0.709,
      sparkLine: sparkline,
    },
    {
      name: "Delirium Tablet",
      baseType: "Delirium Tablet",
      variant: "Rare",
      detailsId: "delirium-tablet-rare",
      primaryValue: 0.6583,
      sparkLine: sparkline,
    },
  ],
};

const overviews: LoadedOverview[] = [
  {
    type: "Currency",
    endpoint: "exchange",
    sitePath: "currency",
    overview: currencyOverview,
  },
  {
    type: "UniqueFlasks",
    endpoint: "stash",
    sitePath: "unique-flasks",
    overview: uniqueFlasks,
  },
  {
    type: "PrecursorTablets",
    endpoint: "stash",
    sitePath: "precursor-tablets",
    overview: precursorTablets,
  },
];

const index = buildPriceIndex(overviews, "conquerorsofwraeclast");

describe("overviewUrl", () => {
  it("asks the exchange endpoint with the league encoded", () => {
    expect(
      overviewUrl(
        { type: "Ritual", endpoint: "exchange", sitePath: "omens" },
        "Conquerors of Wraeclast",
      ),
    ).toBe(
      "poe.ninja/poe2/api/economy/exchange/current/overview?league=Conquerors%20of%20Wraeclast&type=Ritual",
    );
  });

  it("asks the stash endpoint for unique items", () => {
    expect(
      overviewUrl(
        { type: "UniqueFlasks", endpoint: "stash", sitePath: "unique-flasks" },
        "Standard",
      ),
    ).toBe(
      "poe.ninja/poe2/api/economy/stash/current/item/overview?league=Standard&type=UniqueFlasks",
    );
  });
});

describe("buildPriceIndex", () => {
  it("prices currency exchange items by name, in divines", () => {
    expect(findPrice(index, { name: "Orb of Alchemy" })).toEqual({
      name: "Orb of Alchemy",
      primaryValue: 0.005495,
      detailsId: "orb-of-alchemy",
      sparkline,
      volumePrimaryValue: 470.2,
      maxVolumeCurrency: "chaos",
      maxVolumeRate: 9.17,
      cx: true,
      url: "https://poe.ninja/poe2/economy/conquerorsofwraeclast/currency/orb-of-alchemy",
    });
  });

  it("prices uniques by name and base type", () => {
    const price = findPrice(index, {
      name: "Cradle of Blood",
      variant: "Anemic Flask",
    });

    expect(price?.primaryValue).toBe(5.57);
    expect(price?.cx).toBe(false);
    expect(price?.url).toBe(
      "https://poe.ninja/poe2/economy/conquerorsofwraeclast/unique-flasks/cradle-of-blood-anemic-flask",
    );
  });

  it("prices uniques asked for by name only", () => {
    expect(findPrice(index, { name: "Cradle of Blood" })?.primaryValue).toBe(
      5.57,
    );
  });

  it("prices tablets by rarity", () => {
    expect(
      findPrice(index, { name: "Delirium Tablet", variant: "Rare" })
        ?.primaryValue,
    ).toBe(0.6583);
  });

  it("skips exchange lines without item names", () => {
    expect(index.size).toBeGreaterThan(0);
    expect(
      [...index.values()].some((price) => price.name === "line-without-item"),
    ).toBe(false);
  });

  it("finds nothing for items poe.ninja does not list", () => {
    expect(findPrice(index, { name: "Sapphire Ring" })).toBeNull();
  });
});

describe("exchangeRates", () => {
  it("takes divine rates from the currency overview", () => {
    expect(exchangeRates(overviews)).toEqual({ exalted: 285.7, chaos: 19.85 });
  });

  it("has no rates without the currency overview", () => {
    expect(exchangeRates(overviews.slice(1))).toBeUndefined();
  });
});
