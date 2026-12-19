import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/vue";
import type { Waystone } from "@ipc/types";
import WaystoneCell from "@/dashboard/WaystoneCell.vue";
import { renderWithI18n } from "@specs/render-with-i18n";

const rareTier14: Waystone = {
  name: "Waystone (Tier 14)",
  tier: 14,
  monsterLevel: 78,
  rarity: "Rare",
  isCorrupted: true,
  itemRarity: 52,
  modifiers: [
    { matcher: "#% more Monster Life", roll: 20 },
    { matcher: "Monsters are Armoured" },
  ],
};

describe("WaystoneCell", () => {
  it("says when no waystone was checked for the run", () => {
    renderWithI18n(WaystoneCell, { props: { waystone: undefined } });

    expect(screen.getByText("Not checked")).toBeTruthy();
  });

  it("shows tier, rarity, corruption and bonuses", () => {
    renderWithI18n(WaystoneCell, { props: { waystone: rareTier14 } });

    expect(screen.getByText("T14", { exact: false })).toBeTruthy();
    expect(screen.getByText("Rare")).toBeTruthy();
    expect(screen.getByText("corrupted")).toBeTruthy();
    expect(
      screen.getByText("2 mods, +52% rarity", { exact: false }),
    ).toBeTruthy();
  });

  it("lists the modifiers when you hover", () => {
    const { container } = renderWithI18n(WaystoneCell, {
      props: { waystone: rareTier14 },
    });

    expect(container.querySelector("[title]")?.getAttribute("title")).toBe(
      "20% more Monster Life\nMonsters are Armoured",
    );
  });
});
