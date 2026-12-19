import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/vue";
import RunSummary from "@/dashboard/RunSummary.vue";
import { renderWithI18n } from "@specs/render-with-i18n";
import { mapRun } from "./map-run-fixtures";

const MINUTE = 60_000;

describe("RunSummary", () => {
  it("adds up runs, map time, average run time and deaths", () => {
    renderWithI18n(RunSummary, {
      props: {
        title: "Today",
        runs: [
          mapRun({ id: "a", activeMs: 4 * MINUTE, deaths: 1 }),
          mapRun({ id: "b", activeMs: 8 * MINUTE, deaths: 2 }),
        ],
      },
    });

    expect(screen.getByText("Today")).toBeTruthy();
    expect(screen.getByText("Maps run").nextElementSibling?.textContent).toBe(
      "2",
    );
    expect(
      screen.getByText("Time in maps").nextElementSibling?.textContent,
    ).toBe("12:00");
    expect(
      screen.getByText("Average run").nextElementSibling?.textContent,
    ).toBe("6:00");
    expect(screen.getByText("Deaths").nextElementSibling?.textContent).toBe(
      "3",
    );
  });

  it("shows zeros when there are no runs", () => {
    renderWithI18n(RunSummary, { props: { title: "Today", runs: [] } });

    expect(
      screen.getByText("Average run").nextElementSibling?.textContent,
    ).toBe("0:00");
  });
});
