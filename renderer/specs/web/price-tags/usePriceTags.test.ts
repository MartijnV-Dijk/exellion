import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  tierByTagId,
  usePriceTags,
  type PriceTag,
} from "@/web/price-tags/usePriceTags";

const exalted = { abbrev: "ex", perDivine: 100 };

function tag(overrides: Partial<Omit<PriceTag, "id">> = {}) {
  return {
    x: 100,
    y: 100,
    name: "Omen of Chance",
    divines: 1,
    currency: exalted,
    ...overrides,
  };
}

describe("tierByTagId", () => {
  const tags: PriceTag[] = [
    { id: 1, ...tag({ divines: 7 }) },
    { id: 2, ...tag({ divines: 2 }) },
    { id: 3, ...tag({ divines: 0.5 }) },
    { id: 4, ...tag({ divines: null }) },
  ];

  it("crowns the most valuable item", () => {
    expect(tierByTagId(tags).get(1)).toBe("best");
  });

  it("highlights items worth at least a quarter of the best", () => {
    expect(tierByTagId(tags).get(2)).toBe("high");
    expect(tierByTagId(tags).get(3)).toBe("normal");
  });

  it("marks items without a price", () => {
    expect(tierByTagId(tags).get(4)).toBe("unpriced");
  });

  it("crowns nothing when nothing has a value", () => {
    expect(tierByTagId([{ id: 1, ...tag({ divines: 0 }) }]).get(1)).toBe(
      "normal",
    );
  });
});

describe("usePriceTags", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    usePriceTags().clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("pins a tag per item", () => {
    const { add, tags } = usePriceTags();

    add(tag({ x: 100 }));
    add(tag({ x: 200 }));

    expect(tags.value.map((pinned) => pinned.x)).toEqual([100, 200]);
  });

  it("replaces the tag when the same item is tagged again", () => {
    const { add, tags } = usePriceTags();

    add(tag({ x: 100, divines: 1 }));
    add(tag({ x: 110, divines: 3 }));

    expect(tags.value).toHaveLength(1);
    expect(tags.value[0].divines).toBe(3);
  });

  it("clears every tag", () => {
    const { add, clear, tags } = usePriceTags();
    add(tag());

    clear();

    expect(tags.value).toEqual([]);
  });

  it("clears itself after five quiet minutes", () => {
    const { add, tags } = usePriceTags();
    add(tag());

    vi.advanceTimersByTime(5 * 60_000);

    expect(tags.value).toEqual([]);
  });

  it("restarts the five minutes with every new tag", () => {
    const { add, tags } = usePriceTags();
    add(tag({ x: 100 }));
    vi.advanceTimersByTime(4 * 60_000);

    add(tag({ x: 200 }));
    vi.advanceTimersByTime(4 * 60_000);

    expect(tags.value).toHaveLength(2);
  });
});
