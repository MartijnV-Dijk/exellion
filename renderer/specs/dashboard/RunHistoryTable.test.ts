import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/vue";
import RunHistoryTable from "@/dashboard/RunHistoryTable.vue";
import { renderWithI18n } from "@specs/render-with-i18n";
import { mapRun } from "./map-run-fixtures";

describe("RunHistoryTable", () => {
  it("shows one row per run with readable map names and times", () => {
    renderWithI18n(RunHistoryTable, {
      props: {
        runs: [
          mapRun({
            id: "a",
            areaId: "MapAugury",
            areaLevel: 80,
            activeMs: 10 * 60_000,
            entries: 2,
            sideAreas: ["Abyss_Depths2"],
          }),
          mapRun({ id: "b", areaId: "MapSpring_" }),
        ],
      },
    });

    expect(screen.getAllByRole("row")).toHaveLength(3);
    expect(screen.getByText("Augury")).toBeTruthy();
    expect(screen.getByText("Spring")).toBeTruthy();
    expect(screen.getByText("10:00")).toBeTruthy();
    expect(screen.getByText("Abyss Depths2")).toBeTruthy();
  });

  it("highlights the run still in progress and runs with deaths", () => {
    renderWithI18n(RunHistoryTable, {
      props: { runs: [mapRun({ finished: false, deaths: 2 })] },
    });

    const [, row] = screen.getAllByRole("row");
    expect(row.className).toContain("text-yellow-300");
    expect(screen.getByText("2").className).toContain("text-red-400");
  });
});
