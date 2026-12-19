import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/vue";
import type { PobStatChange } from "@ipc/types";
import StatChangeRow from "@/web/price-check/upgrade-check/StatChangeRow.vue";
import { renderWithI18n } from "@specs/render-with-i18n";

function renderRow(change: PobStatChange) {
  return renderWithI18n(StatChangeRow, { props: { change } });
}

describe("StatChangeRow", () => {
  it("shows the label, signed difference and percent", () => {
    renderRow({
      stat: "CombinedAvg",
      label: "Combined Total Damage",
      before: 19343,
      after: 20156.6,
      diff: 813.6,
      percent: 4.21,
      better: true,
    });

    expect(screen.getByText("Combined Total Damage")).toBeTruthy();
    expect(screen.getByText(/\+814/)).toBeTruthy();
    expect(screen.getByText("(+4.2%)")).toBeTruthy();
  });

  it("keeps one decimal for small differences", () => {
    renderRow({
      stat: "CritChance",
      label: "Crit Chance",
      before: 30.1,
      after: 34.7,
      diff: 4.6,
      better: true,
    });

    expect(screen.getByText(/\+4\.6/)).toBeTruthy();
  });

  it("colours better changes green and worse changes red", () => {
    const { container, unmount } = renderRow({
      stat: "Life",
      label: "Total Life",
      before: 1698,
      after: 1791,
      diff: 93,
      better: true,
    });
    expect(container.querySelector(".text-green-400")).toBeTruthy();
    unmount();

    const worse = renderRow({
      stat: "ColdResist",
      label: "Cold Resistance",
      before: 75,
      after: 54,
      diff: -21,
      better: false,
    });
    expect(worse.container.querySelector(".text-red-400")).toBeTruthy();
  });

  it("leaves out the percent when PoB gives none", () => {
    renderRow({
      stat: "ColdResist",
      label: "Cold Resistance",
      before: 75,
      after: 54,
      diff: -21,
      better: false,
    });

    expect(screen.queryByText(/%\)/)).toBeNull();
  });
});
