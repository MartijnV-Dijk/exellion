import { beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { render, screen } from "@testing-library/vue";
import LootToast from "@/web/map-runs/LootToast.vue";
import { useLootToast } from "@/web/map-runs/useLootToast";

describe("LootToast", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useLootToast().message.value = null;
  });

  it("shows nothing until loot is added", () => {
    render(LootToast);

    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows the confirmation", async () => {
    render(LootToast);

    useLootToast().show({
      text: "Divine Orb added to Augury: 1.00 div",
      isWarning: false,
    });
    await nextTick();

    expect(screen.getByRole("status").textContent).toContain(
      "Divine Orb added to Augury: 1.00 div",
    );
  });

  it("marks warnings", async () => {
    render(LootToast);

    useLootToast().show({ text: "No map run yet", isWarning: true });
    await nextTick();

    expect(screen.getByRole("status").className).toContain("bg-yellow-700");
  });

  it("goes away after three seconds", () => {
    useLootToast().show({ text: "Divine Orb added", isWarning: false });

    vi.advanceTimersByTime(3000);

    expect(useLootToast().message.value).toBeNull();
  });
});
