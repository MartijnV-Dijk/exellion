import { describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/vue";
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

  it("opens and closes the waystone details of a run", async () => {
    renderWithI18n(RunHistoryTable, {
      props: {
        runs: [
          mapRun({
            id: "with-waystone",
            waystone: {
              name: "Waystone (Tier 15)",
              tier: 15,
              monsterLevel: 79,
              rarity: "Rare",
              isCorrupted: false,
              modifiers: [{ matcher: "#% more Monster Life", roll: 20 }],
            },
          }),
        ],
      },
    });
    const toggle = screen.getByRole("button");
    expect(screen.queryByText("20% more Monster Life")).toBeNull();

    await fireEvent.click(toggle);
    expect(screen.getByText("20% more Monster Life")).toBeTruthy();
    expect(toggle.getAttribute("aria-expanded")).toBe("true");

    await fireEvent.click(toggle);
    expect(screen.queryByText("20% more Monster Life")).toBeNull();
  });

  it("offers no details for runs without a waystone", () => {
    renderWithI18n(RunHistoryTable, { props: { runs: [mapRun()] } });

    expect(screen.queryByRole("button")).toBeNull();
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

describe("RunHistoryTable loot", () => {
  const divine = {
    name: "Divine Orb",
    stackSize: 1,
    divineValue: 1,
    currency: { abbrev: "ex", perDivine: 100 },
    addedAt: 1,
  };

  it("shows the loot total and item count per run", () => {
    renderWithI18n(RunHistoryTable, {
      props: { runs: [mapRun({ loot: [divine, { ...divine, addedAt: 2 }] })] },
    });

    expect(screen.getByText("2.00 div")).toBeTruthy();
    expect(screen.getByText("2 items")).toBeTruthy();
  });

  it("lists the loot when a run without a waystone is opened", async () => {
    renderWithI18n(RunHistoryTable, {
      props: { runs: [mapRun({ loot: [divine] })] },
    });

    await fireEvent.click(screen.getByRole("button"));

    expect(screen.getByText("Divine Orb")).toBeTruthy();
  });

  it("says when no loot was logged", () => {
    renderWithI18n(RunHistoryTable, { props: { runs: [mapRun()] } });

    expect(screen.getByText("None logged")).toBeTruthy();
  });
});

describe("RunHistoryTable item count", () => {
  it("uses the singular for one item", () => {
    renderWithI18n(RunHistoryTable, {
      props: {
        runs: [
          mapRun({
            loot: [
              {
                name: "Chaos Orb",
                stackSize: 4,
                divineValue: 0.004,
                currency: { abbrev: "ex", perDivine: 100 },
                addedAt: 1,
              },
            ],
          }),
        ],
      },
    });

    expect(screen.getByText("1 item")).toBeTruthy();
  });
});
