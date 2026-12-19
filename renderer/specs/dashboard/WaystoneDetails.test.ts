import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/vue";
import type { Waystone } from "@ipc/types";
import WaystoneDetails from "@/dashboard/WaystoneDetails.vue";
import { renderWithI18n } from "@specs/render-with-i18n";

const rareTier14: Waystone = {
  name: "Waystone (Tier 14)",
  tier: 14,
  monsterLevel: 78,
  rarity: "Rare",
  isCorrupted: false,
  itemRarity: 52,
  packSize: 9,
  revives: 2,
  modifiers: [
    { matcher: "#% more Monster Life", roll: 20 },
    { matcher: "Monsters are Armoured" },
  ],
};

function valueOf(label: string) {
  return screen.getByText(label).nextElementSibling?.textContent;
}

describe("WaystoneDetails", () => {
  it("lists every modifier with its roll", () => {
    renderWithI18n(WaystoneDetails, { props: { waystone: rareTier14 } });

    expect(screen.getByText("20% more Monster Life")).toBeTruthy();
    expect(screen.getByText("Monsters are Armoured")).toBeTruthy();
  });

  it("shows bonuses as percentages and levels as plain numbers", () => {
    renderWithI18n(WaystoneDetails, { props: { waystone: rareTier14 } });

    expect(valueOf("Monster level")).toBe("78");
    expect(valueOf("Item rarity")).toBe("+52%");
    expect(valueOf("Pack size")).toBe("+9%");
    expect(valueOf("Revives")).toBe("2");
  });

  it("leaves out bonuses the waystone does not have", () => {
    renderWithI18n(WaystoneDetails, { props: { waystone: rareTier14 } });

    expect(screen.queryByText("Monster rarity")).toBeNull();
  });

  it("says so when a waystone has no modifiers", () => {
    renderWithI18n(WaystoneDetails, {
      props: { waystone: { ...rareTier14, rarity: "Normal", modifiers: [] } },
    });

    expect(screen.getByText("No modifiers")).toBeTruthy();
  });
});
