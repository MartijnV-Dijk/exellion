import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/vue";
import { nextTick } from "vue";
import type { IpcEventPayload } from "@ipc/types";
import { Host } from "@/web/background/IPC";
import { ItemCategory, type ParsedItem } from "@/parser";
import UpgradeCheck from "@/web/price-check/upgrade-check/UpgradeCheck.vue";
import { defaultConfigMock } from "../../../vitest.setup";
import { renderWithI18n } from "./render-with-i18n";

type ComparisonResponse = IpcEventPayload<"MAIN->CLIENT::pob-comparison">;

const ringText = "Item Class: Rings\nRarity: Rare\nGloom Loop\nSapphire Ring";

function ring(overrides: Partial<ParsedItem> = {}) {
  return {
    category: ItemCategory.Ring,
    rawText: ringText,
    isUnidentified: false,
    ...overrides,
  } as ParsedItem;
}

function sentRequestId() {
  const [event] = vi.mocked(Host.sendEvent).mock.lastCall!;
  return (event.payload as { requestId: string }).requestId;
}

async function respond(response: ComparisonResponse) {
  const [, onComparison] = vi
    .mocked(Host.onEvent)
    .mock.calls.findLast(([name]) => name === "MAIN->CLIENT::pob-comparison")!;
  (onComparison as (payload: ComparisonResponse) => void)(response);
  await nextTick();
}

describe("UpgradeCheck", () => {
  beforeEach(() => {
    vi.mocked(Host.sendEvent).mockClear();
    vi.mocked(Host.onEvent).mockClear();
    defaultConfigMock({ pobBuildPath: "C:/Builds/shadow.xml" });
  });

  it("stays hidden for items you cannot equip", () => {
    renderWithI18n(UpgradeCheck, {
      props: { item: ring({ category: ItemCategory.Currency }) },
    });

    expect(screen.queryByText("Upgrade check")).toBeNull();
    expect(Host.sendEvent).not.toHaveBeenCalled();
  });

  it("stays hidden for unidentified items", () => {
    renderWithI18n(UpgradeCheck, {
      props: { item: ring({ isUnidentified: true }) },
    });

    expect(screen.queryByText("Upgrade check")).toBeNull();
  });

  it("asks for a build when none is set", () => {
    defaultConfigMock({ pobBuildPath: null });

    renderWithI18n(UpgradeCheck, { props: { item: ring() } });

    expect(screen.getByText(/Set your Path of Building build/)).toBeTruthy();
    expect(Host.sendEvent).not.toHaveBeenCalled();
  });

  it("sends the copied item text to Path of Building", () => {
    renderWithI18n(UpgradeCheck, { props: { item: ring() } });

    expect(Host.sendEvent).toHaveBeenCalledWith({
      name: "CLIENT->MAIN::pob-compare",
      payload: { requestId: expect.any(String), itemText: ringText },
    });
    expect(screen.getByText("Checking against your build...")).toBeTruthy();
  });

  it("shows a result per slot", async () => {
    renderWithI18n(UpgradeCheck, { props: { item: ring() } });

    await respond({
      requestId: sentRequestId(),
      ok: true,
      comparison: {
        item: {
          name: "Gloom Loop",
          base: "Sapphire Ring",
          rarity: "RARE",
          type: "Ring",
        },
        slots: [
          {
            slot: "Ring 1",
            label: "Ring 1",
            replacing: "Old Ring",
            player: [],
          },
          { slot: "Ring 2", label: "Ring 2", replacing: null, player: [] },
        ],
      },
    });

    expect(screen.getByText("Ring 1", { exact: false })).toBeTruthy();
    expect(screen.getByText("Ring 2", { exact: false })).toBeTruthy();
  });

  it("says so when no slot takes the item", async () => {
    renderWithI18n(UpgradeCheck, { props: { item: ring() } });

    await respond({
      requestId: sentRequestId(),
      ok: true,
      comparison: {
        item: {
          name: "Gloom Loop",
          base: "Sapphire Ring",
          rarity: "RARE",
          type: "Ring",
        },
        slots: [],
      },
    });

    expect(
      screen.getByText("Your build has no slot for this item."),
    ).toBeTruthy();
  });

  it("shows the error Path of Building reports", async () => {
    renderWithI18n(UpgradeCheck, { props: { item: ring() } });

    await respond({
      requestId: sentRequestId(),
      ok: false,
      error: "PoB does not recognise this item's base type",
    });

    expect(
      screen.getByText("PoB does not recognise this item's base type"),
    ).toBeTruthy();
  });

  it("ignores answers to other requests", async () => {
    renderWithI18n(UpgradeCheck, { props: { item: ring() } });

    await respond({ requestId: "someone-else", ok: false, error: "Not mine" });

    expect(screen.queryByText("Not mine")).toBeNull();
    expect(screen.getByText("Checking against your build...")).toBeTruthy();
  });
});
