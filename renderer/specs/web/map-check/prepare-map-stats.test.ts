import { beforeEach, describe, expect, it } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { parseClipboard } from "@/parser";
import { prepareMapStats } from "@/web/map-check/prepare-map-stats";
import { TwoLineOneImplicitItem } from "../../Parser/items";

describe("prepareMapStats", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("prepares tablet modifiers so they can be marked good or bad", () => {
    const tablet = parseClipboard(
      TwoLineOneImplicitItem.rawText,
    )._unsafeUnwrap();

    const matchers = prepareMapStats(tablet).map((stat) => stat.matcher);

    expect(matchers).toContain("#% increased Pack Size");
    expect(matchers).toContain("#% increased Magic Monsters");
  });
});
