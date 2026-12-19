import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/vue";
import type { LootItem } from "@ipc/types";
import LootList from "@/dashboard/LootList.vue";
import { renderWithI18n } from "@specs/render-with-i18n";

const exalted = { abbrev: "ex", perDivine: 100 };

const loot: LootItem[] = [
  {
    name: "Exalted Orb",
    stackSize: 12,
    divineValue: 0.01,
    currency: exalted,
    addedAt: 1,
  },
  {
    name: "Divine Orb",
    stackSize: 1,
    divineValue: 1,
    currency: exalted,
    addedAt: 2,
  },
  {
    name: "Gloom Loop",
    stackSize: 1,
    divineValue: null,
    currency: exalted,
    addedAt: 3,
  },
];

describe("LootList", () => {
  it("lists each item with its value", () => {
    renderWithI18n(LootList, { props: { loot } });

    expect(screen.getByText("12 ex")).toBeTruthy();
    expect(screen.getByText("1.00 div")).toBeTruthy();
  });

  it("shows the stack size for stacks", () => {
    renderWithI18n(LootList, { props: { loot } });

    expect(screen.getByText("x12")).toBeTruthy();
  });

  it("marks items without a price", () => {
    renderWithI18n(LootList, { props: { loot } });

    expect(screen.getByText("no price").className).toContain("text-gray-500");
  });
});
