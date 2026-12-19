import { beforeEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";
import { screen } from "@testing-library/vue";
import PriceTags from "@/web/price-tags/PriceTags.vue";
import { usePriceTags } from "@/web/price-tags/usePriceTags";
import { renderWithI18n } from "@specs/render-with-i18n";

const exalted = { abbrev: "ex", perDivine: 100 };

describe("PriceTags", () => {
  beforeEach(() => {
    usePriceTags().clear();
  });

  it("pins each price just above where the item was hovered", async () => {
    renderWithI18n(PriceTags);

    usePriceTags().add({
      x: 300,
      y: 400,
      name: "Omen of Chance",
      divines: 7.13,
      currency: exalted,
    });
    await nextTick();

    const pinned = screen.getByRole("note", { name: "Omen of Chance" });
    expect(pinned.textContent).toContain("7.13 div");
    expect(pinned.style.left).toBe("300px");
    expect(pinned.style.top).toBe("394px");
  });

  it("crowns the most valuable item", async () => {
    renderWithI18n(PriceTags);

    usePriceTags().add({
      x: 100,
      y: 100,
      name: "Omen of Chance",
      divines: 7.13,
      currency: exalted,
    });
    usePriceTags().add({
      x: 300,
      y: 100,
      name: "Exalted Orb",
      divines: 0.0035,
      currency: exalted,
    });
    await nextTick();

    const best = screen.getByRole("note", { name: "Omen of Chance" });
    expect(best.querySelector(".fa-crown")).toBeTruthy();
    expect(
      screen.getByRole("note", { name: "Exalted Orb" }).textContent,
    ).toContain("0.4 ex");
  });

  it("says when an item has no price", async () => {
    renderWithI18n(PriceTags);

    usePriceTags().add({
      x: 100,
      y: 100,
      name: "Gloom Loop",
      divines: null,
      currency: exalted,
    });
    await nextTick();

    expect(
      screen.getByRole("note", { name: "Gloom Loop" }).textContent,
    ).toContain("no price");
  });
});
