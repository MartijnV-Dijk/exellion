import { describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/vue";
import type { PobBuildStatus } from "@ipc/types";
import BuildStatusLine from "@/web/price-check/upgrade-check/BuildStatusLine.vue";
import { renderWithI18n } from "@specs/render-with-i18n";

const HOUR_MS = 60 * 60 * 1000;

function renderStatus(build: Partial<PobBuildStatus> = {}) {
  return renderWithI18n(BuildStatusLine, {
    props: {
      build: {
        name: "shadow",
        savedAt: Date.now() - 2 * HOUR_MS,
        equippedSinceSave: [],
        ...build,
      },
    },
  });
}

describe("BuildStatusLine", () => {
  it("names the build and when it was saved", () => {
    renderStatus();

    expect(
      screen.getByText("Compared with shadow,", { exact: false }),
    ).toBeTruthy();
    expect(screen.getByText("saved 2 hours ago")).toBeTruthy();
  });

  it("highlights a build saved more than a day ago", () => {
    renderStatus({ savedAt: Date.now() - 30 * HOUR_MS });

    expect(screen.getByText("saved 1 day ago").className).toContain(
      "text-yellow-500",
    );
  });

  it("does not highlight a recent build", () => {
    renderStatus();

    expect(screen.getByText("saved 2 hours ago").className).not.toContain(
      "text-yellow-500",
    );
  });

  it("lists items equipped since the save and offers to undo them", async () => {
    const { emitted } = renderStatus({
      equippedSinceSave: [{ slot: "Ring 2", itemName: "Gloom Loop" }],
    });

    expect(
      screen.getByText("Equipped since then: Gloom Loop (Ring 2).", {
        exact: false,
      }),
    ).toBeTruthy();
    await fireEvent.click(screen.getByText("Use the PoB file again"));
    expect(emitted().reload).toHaveLength(1);
  });

  it("hides the undo when nothing was equipped", () => {
    renderStatus();

    expect(screen.queryByText("Use the PoB file again")).toBeNull();
  });
});
