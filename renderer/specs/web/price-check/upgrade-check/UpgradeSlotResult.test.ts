import { describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/vue";
import type { PobSlotComparison } from "@ipc/types";
import UpgradeSlotResult from "@/web/price-check/upgrade-check/UpgradeSlotResult.vue";
import { renderWithI18n } from "@specs/render-with-i18n";

const ringOneComparison: PobSlotComparison = {
  slot: "Ring 1",
  label: "Ring 1",
  replacing: "Oblivion Grip, Unset Ring",
  player: [
    {
      stat: "CritChance",
      label: "Crit Chance",
      before: 30,
      after: 31,
      diff: 1,
      better: true,
    },
    {
      stat: "CombinedAvg",
      label: "Combined Total Damage",
      before: 19343,
      after: 20156,
      diff: 813,
      percent: 4.2,
      better: true,
    },
    {
      stat: "TotalEHP",
      label: "Effective Hit Pool",
      before: 14075,
      after: 13263,
      diff: -812,
      percent: -5.8,
      better: false,
    },
    {
      stat: "ColdResist",
      label: "Cold Resistance",
      before: 75,
      after: 54,
      diff: -21,
      better: false,
    },
  ],
};

function renderSlot(comparison: PobSlotComparison) {
  return renderWithI18n(UpgradeSlotResult, { props: { comparison } });
}

describe("UpgradeSlotResult", () => {
  it("names the slot and the item it replaces", () => {
    renderSlot(ringOneComparison);

    expect(
      screen.getByText("replacing Oblivion Grip, Unset Ring"),
    ).toBeTruthy();
  });

  it("says when the slot is empty", () => {
    renderSlot({ ...ringOneComparison, replacing: null });

    expect(screen.getByText("replacing an empty slot")).toBeTruthy();
  });

  it("shows the verdict", () => {
    renderSlot(ringOneComparison);

    expect(screen.getByText("Trade-off")).toBeTruthy();
  });

  it("warns when a resistance drops", () => {
    renderSlot(ringOneComparison);

    expect(screen.getByText("Cold Resistance drops to 54%")).toBeTruthy();
  });

  it("shows only key changes until all changes are opened", async () => {
    renderSlot(ringOneComparison);
    const critRow = screen.getByText("Crit Chance").closest("div");
    expect(critRow?.style.display).toBe("none");

    await fireEvent.click(screen.getByText("Show all 4 changes"));

    expect(critRow?.style.display).toBe("");
    expect(screen.getByText("Hide changes")).toBeTruthy();
  });

  it("lists minion changes under their own heading", () => {
    renderSlot({
      ...ringOneComparison,
      minion: [
        {
          stat: "CombinedDPS",
          label: "Combined DPS",
          before: 100,
          after: 120,
          diff: 20,
          percent: 20,
          better: true,
        },
      ],
    });

    expect(screen.getByText("Minion")).toBeTruthy();
    expect(screen.getByText("Show all 5 changes")).toBeTruthy();
  });

  it("asks to equip the item in this slot", async () => {
    const { emitted } = renderSlot(ringOneComparison);

    await fireEvent.click(screen.getByText("I equipped this"));

    expect(emitted().equip).toEqual([["Ring 1"]]);
  });

  it("offers no equip when the item changes nothing in this slot", () => {
    renderSlot({ ...ringOneComparison, player: [] });

    expect(screen.queryByText("I equipped this")).toBeNull();
  });
});
