import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/vue";
import { nextTick } from "vue";
import type {
  IpcEvent,
  IpcEventPayload,
  PobBuildStatus,
  PobSlotComparison,
} from "@ipc/types";
import { Host } from "@/web/background/IPC";
import { ItemCategory, type ParsedItem } from "@/parser";
import UpgradeCheck from "@/web/price-check/upgrade-check/UpgradeCheck.vue";
import { defaultConfigMock } from "../../../vitest.setup";
import { renderWithI18n } from "@specs/render-with-i18n";

type ComparisonResponse = IpcEventPayload<"MAIN->CLIENT::pob-comparison">;
type CompareRequest = IpcEventPayload<"CLIENT->MAIN::pob-compare">;

const ringText = "Item Class: Rings\nRarity: Rare\nGloom Loop\nSapphire Ring";

const shadowBuild: PobBuildStatus = {
  name: "shadow",
  savedAt: Date.now() - 5 * 60 * 1000,
  equippedSinceSave: [],
};

const ringSlots: PobSlotComparison[] = [
  {
    slot: "Ring 1",
    label: "Ring 1",
    replacing: "Old Ring",
    player: [
      {
        stat: "Life",
        label: "Total Life",
        before: 100,
        after: 150,
        diff: 50,
        percent: 50,
        better: true,
      },
    ],
  },
  { slot: "Ring 2", label: "Ring 2", replacing: null, player: [] },
];

function ring(overrides: Partial<ParsedItem> = {}) {
  return {
    category: ItemCategory.Ring,
    rawText: ringText,
    isUnidentified: false,
    ...overrides,
  } as ParsedItem;
}

function lastRequest() {
  const [event] = vi.mocked(Host.sendEvent).mock.lastCall!;
  return (event as Extract<IpcEvent, { name: "CLIENT->MAIN::pob-compare" }>)
    .payload as CompareRequest;
}

async function respond(response: ComparisonResponse) {
  const [, onComparison] = vi
    .mocked(Host.onEvent)
    .mock.calls.findLast(([name]) => name === "MAIN->CLIENT::pob-comparison")!;
  (onComparison as (payload: ComparisonResponse) => void)(response);
  await nextTick();
}

async function respondWithSlots(
  slots: PobSlotComparison[],
  build: PobBuildStatus = shadowBuild,
) {
  await respond({
    requestId: lastRequest().requestId,
    ok: true,
    comparison: {
      item: {
        name: "Gloom Loop",
        base: "Sapphire Ring",
        rarity: "RARE",
        type: "Ring",
      },
      slots,
    },
    build,
  });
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

    expect(lastRequest()).toEqual({
      requestId: expect.any(String),
      itemText: ringText,
      beforeCompare: undefined,
    });
    expect(screen.getByText("Checking against your build...")).toBeTruthy();
  });

  it("shows a result per slot and the build it compared with", async () => {
    renderWithI18n(UpgradeCheck, { props: { item: ring() } });

    await respondWithSlots(ringSlots);

    expect(screen.getByText("Ring 1", { exact: false })).toBeTruthy();
    expect(screen.getByText("Ring 2", { exact: false })).toBeTruthy();
    expect(
      screen.getByText("Compared with shadow,", { exact: false }),
    ).toBeTruthy();
  });

  it("equips the item in the chosen slot and compares again", async () => {
    renderWithI18n(UpgradeCheck, { props: { item: ring() } });
    await respondWithSlots(ringSlots);

    await fireEvent.click(screen.getByText("I equipped this"));

    expect(lastRequest()).toEqual({
      requestId: expect.any(String),
      itemText: ringText,
      beforeCompare: { action: "equip", slot: "Ring 1" },
    });
    expect(screen.getByText("Checking against your build...")).toBeTruthy();
  });

  it("goes back to the PoB file after equipping", async () => {
    renderWithI18n(UpgradeCheck, { props: { item: ring() } });
    await respondWithSlots(ringSlots, {
      ...shadowBuild,
      equippedSinceSave: [{ slot: "Ring 1", itemName: "Gloom Loop" }],
    });

    await fireEvent.click(screen.getByText("Use the PoB file again"));

    expect(lastRequest().beforeCompare).toEqual({ action: "reload-build" });
  });

  it("says so when no slot takes the item", async () => {
    renderWithI18n(UpgradeCheck, { props: { item: ring() } });

    await respondWithSlots([]);

    expect(
      screen.getByText("Your build has no slot for this item."),
    ).toBeTruthy();
  });

  it("shows the error Path of Building reports", async () => {
    renderWithI18n(UpgradeCheck, { props: { item: ring() } });

    await respond({
      requestId: lastRequest().requestId,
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
