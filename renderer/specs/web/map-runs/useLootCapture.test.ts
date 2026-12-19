import { beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, nextTick, shallowRef } from "vue";
import { flushPromises } from "@vue/test-utils";
import type { IpcEventPayload, LootItem } from "@ipc/types";
import { Host } from "@/web/background/IPC";
import { init } from "@/assets/data";
import { setupTests } from "@specs/vitest.setup";
import { renderWithI18n } from "@specs/render-with-i18n";
import { useLootCapture } from "@/web/map-runs/useLootCapture";
import { useLootToast } from "@/web/map-runs/useLootToast";
import { mapRun } from "../../dashboard/map-run-fixtures";

const addLoot = vi.fn();
const findPriceByQuery = vi.fn();

vi.mock("@/web/client-log/client-log", () => ({
  useClientLog: () => ({ addLoot }),
}));

vi.mock("@/web/background/Prices", () => ({
  usePoeninja: () => ({
    findPriceByQuery,
    loadPricesForUse: vi.fn(async () => {}),
    xchgRate: shallowRef(100),
    xchgRateCurrency: shallowRef({ id: "exalted", abbrev: "ex" }),
  }),
}));

type ItemText = IpcEventPayload<"MAIN->CLIENT::item-text">;

const exaltedStack = `Item Class: Stackable Currency
Rarity: Currency
Exalted Orb
--------
Stack Size: 12/20
--------
Augments a Magic or Rare item with a new random modifier
--------
Right click this item then left click a magic or rare item to apply it.`;

const CaptureHost = defineComponent({
  setup() {
    useLootCapture();
    return () => null;
  },
});

async function pressLootHotkey(clipboard: string, target = "add-loot") {
  const [, onItemText] = vi
    .mocked(Host.onEvent)
    .mock.calls.findLast(([name]) => name === "MAIN->CLIENT::item-text")!;
  (onItemText as (payload: ItemText) => void)({
    target,
    clipboard,
    position: { x: 0, y: 0 },
    focusOverlay: false,
  });
  await flushPromises();
  await nextTick();
}

describe("useLootCapture", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
    vi.mocked(Host.onEvent).mockClear();
    addLoot.mockReset();
    findPriceByQuery.mockReset();
    renderWithI18n(CaptureHost);
  });

  it("adds the hovered stack with its price to the current run", async () => {
    findPriceByQuery.mockReturnValue({ primaryValue: 0.01 });
    addLoot.mockReturnValue(mapRun({ areaId: "MapSwampTower" }));

    await pressLootHotkey(exaltedStack);

    const [loot] = addLoot.mock.lastCall as [LootItem];
    expect(loot).toMatchObject({
      name: "Exalted Orb",
      stackSize: 12,
      divineValue: 0.01,
      currency: { abbrev: "ex", perDivine: 100 },
    });
    expect(useLootToast().message.value).toEqual({
      text: "Exalted Orb x12 added to Swamp Tower: 12 ex",
      isWarning: false,
    });
  });

  it("still adds items without a price and says so", async () => {
    findPriceByQuery.mockReturnValue(null);
    addLoot.mockReturnValue(mapRun({ areaId: "MapSwampTower" }));

    await pressLootHotkey(exaltedStack);

    expect(addLoot).toHaveBeenCalled();
    expect(useLootToast().message.value).toEqual({
      text: "Exalted Orb x12 added to Swamp Tower: no price found",
      isWarning: true,
    });
  });

  it("warns when there is no map run to add to", async () => {
    addLoot.mockReturnValue(null);

    await pressLootHotkey(exaltedStack);

    expect(useLootToast().message.value?.isWarning).toBe(true);
    expect(useLootToast().message.value?.text).toMatch(/No map run yet/);
  });

  it("warns when the copied text is not an item", async () => {
    await pressLootHotkey("not an item at all");

    expect(addLoot).not.toHaveBeenCalled();
    expect(useLootToast().message.value?.text).toBe(
      "Could not read this item.",
    );
  });

  it("ignores items copied by other hotkeys", async () => {
    await pressLootHotkey(exaltedStack, "price-check");

    expect(addLoot).not.toHaveBeenCalled();
  });
});
