import { beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, nextTick, shallowRef } from "vue";
import { flushPromises } from "@vue/test-utils";
import type { IpcEventPayload } from "@ipc/types";
import { Host } from "@/web/background/IPC";
import { renderWithI18n } from "@specs/render-with-i18n";
import { usePriceTagCapture } from "@/web/price-tags/usePriceTagCapture";
import { usePriceTags } from "@/web/price-tags/usePriceTags";

const priceCopiedItem = vi.fn();
const lastZoneLoadAt = shallowRef(0);

vi.mock("@/web/background/useItemPricing", () => ({
  useItemPricing: () => ({ priceCopiedItem }),
}));

vi.mock("@/web/client-log/client-log", () => ({
  useClientLog: () => ({ lastZoneLoadAt }),
}));

type ItemText = IpcEventPayload<"MAIN->CLIENT::item-text">;

const CaptureHost = defineComponent({
  setup() {
    usePriceTagCapture();
    return () => null;
  },
});

function listenerFor(name: string) {
  const [, listener] = vi
    .mocked(Host.onEvent)
    .mock.calls.findLast(([eventName]) => eventName === name)!;
  return listener as (payload: unknown) => void;
}

async function pressPriceTagKey(target = "price-tag") {
  const payload: ItemText = {
    target,
    clipboard: "copied item",
    position: { x: window.screenX + 640, y: window.screenY + 360 },
    focusOverlay: false,
  };
  listenerFor("MAIN->CLIENT::item-text")(payload);
  await flushPromises();
}

describe("usePriceTagCapture", () => {
  beforeEach(() => {
    vi.mocked(Host.onEvent).mockClear();
    priceCopiedItem.mockReset();
    usePriceTags().clear();
    renderWithI18n(CaptureHost);
  });

  it("pins the hovered item's price where the cursor was", async () => {
    priceCopiedItem.mockResolvedValue({
      item: {
        info: { name: "Exalted Orb" },
        stackSize: { value: 10, max: 20 },
      },
      divineValuePerUnit: 0.0035,
      currency: { abbrev: "ex", perDivine: 285 },
    });

    await pressPriceTagKey();

    expect(usePriceTags().tags.value).toEqual([
      {
        id: expect.any(Number),
        x: 640,
        y: 360,
        name: "Exalted Orb",
        divines: 0.035,
        currency: { abbrev: "ex", perDivine: 285 },
      },
    ]);
  });

  it("pins unpriced items too", async () => {
    priceCopiedItem.mockResolvedValue({
      item: { info: { name: "Gloom Loop" } },
      divineValuePerUnit: null,
      currency: null,
    });

    await pressPriceTagKey();

    expect(usePriceTags().tags.value[0].divines).toBeNull();
  });

  it("ignores items copied by other hotkeys", async () => {
    await pressPriceTagKey("price-check");

    expect(priceCopiedItem).not.toHaveBeenCalled();
  });

  it("clears the tags when Escape is pressed in game", () => {
    usePriceTags().add({
      x: 1,
      y: 1,
      name: "Omen",
      divines: 1,
      currency: null,
    });

    listenerFor("MAIN->CLIENT::escape-in-game")(undefined);

    expect(usePriceTags().tags.value).toEqual([]);
  });

  it("clears the tags when you change area", async () => {
    usePriceTags().add({
      x: 1,
      y: 1,
      name: "Omen",
      divines: 1,
      currency: null,
    });

    lastZoneLoadAt.value += 1;
    await nextTick();

    expect(usePriceTags().tags.value).toEqual([]);
  });
});
