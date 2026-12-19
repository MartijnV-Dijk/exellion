import { describe, expect, it } from "vitest";
import type { ParsedItem } from "@/parser";
import { getDetailsId } from "@/web/price-check/trends/getDetailsId";

describe("getDetailsId", () => {
  it("names uncut gems with their level, as poe.ninja lists them", () => {
    const uncutGem = {
      info: { refName: "Uncut Skill Gem", namespace: "ITEM" },
      gemLevel: 19,
    } as ParsedItem;

    expect(getDetailsId(uncutGem)).toEqual({
      ns: "ITEM",
      name: "Uncut Skill Gem (Level 19)",
      variant: undefined,
    });
  });
});
