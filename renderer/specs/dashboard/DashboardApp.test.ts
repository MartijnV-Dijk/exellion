import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/vue";
import { flushPromises } from "@vue/test-utils";
import type { MapRun } from "@ipc/types";
import { Host } from "@/web/background/IPC";
import DashboardApp from "@/dashboard/DashboardApp.vue";
import { renderWithI18n } from "@specs/render-with-i18n";
import { mapRun } from "./map-run-fixtures";

const DAY = 24 * 60 * 60_000;

function serveStoredRuns(runs: MapRun[]) {
  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(JSON.stringify(runs)),
  );
}

async function pushLiveRun(run: MapRun) {
  const [, onRun] = vi
    .mocked(Host.onEvent)
    .mock.calls.findLast(([name]) => name === "MAIN->CLIENT::map-run")!;
  (onRun as (payload: { run: MapRun }) => void)({ run });
  await flushPromises();
}

describe("DashboardApp", () => {
  beforeEach(() => {
    vi.mocked(Host.sendEvent).mockClear();
    vi.mocked(Host.onEvent).mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("explains how to get runs when there are none", async () => {
    serveStoredRuns([]);

    renderWithI18n(DashboardApp);
    await flushPromises();

    expect(screen.getByText(/No map runs yet/)).toBeTruthy();
  });

  it("splits today's runs from all runs", async () => {
    serveStoredRuns([
      mapRun({ id: "today", startedAt: Date.now() }),
      mapRun({ id: "last-week", startedAt: Date.now() - 7 * DAY }),
    ]);

    renderWithI18n(DashboardApp);
    await flushPromises();

    const [todayCount, allTimeCount] = screen
      .getAllByText("Maps run")
      .map((label) => label.nextElementSibling?.textContent);
    expect(todayCount).toBe("1");
    expect(allTimeCount).toBe("2");
  });

  it("adds runs as they happen", async () => {
    serveStoredRuns([]);
    renderWithI18n(DashboardApp);
    await flushPromises();

    await pushLiveRun(mapRun({ id: "live", areaId: "MapMarrow" }));

    expect(screen.getByText("Marrow")).toBeTruthy();
  });

  it("asks Exellion to read Client.txt from the start", async () => {
    serveStoredRuns([]);
    renderWithI18n(DashboardApp);

    await fireEvent.click(screen.getByText("Import history from Client.txt"));

    expect(Host.sendEvent).toHaveBeenCalledWith({
      name: "CLIENT->MAIN::re-parse-log",
      payload: undefined,
    });
  });
});
