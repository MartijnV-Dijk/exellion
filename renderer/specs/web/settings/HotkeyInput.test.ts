import { describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/vue";
import HotkeyInput from "@/web/settings/HotkeyInput.vue";
import { renderWithI18n } from "@specs/render-with-i18n";

function renderInput(props: { noModKeys?: boolean } = {}) {
  const result = renderWithI18n(HotkeyInput, { props });
  return { ...result, input: screen.getByRole("textbox") };
}

describe("HotkeyInput", () => {
  it("records a keyboard hotkey with its modifiers", async () => {
    const { input, emitted } = renderInput();

    await fireEvent.keyUp(input, { code: "KeyD", altKey: true });

    expect(emitted()["update:modelValue"]).toEqual([["Alt + D"]]);
  });

  it("records the mouse side buttons", async () => {
    const { input, emitted } = renderInput();

    await fireEvent.mouseDown(input, { button: 3 });
    await fireEvent.mouseDown(input, { button: 4, ctrlKey: true });

    expect(emitted()["update:modelValue"]).toEqual([
      ["Mouse4"],
      ["Ctrl + Mouse5"],
    ]);
  });

  it("ignores ordinary clicks", async () => {
    const { input, emitted } = renderInput();

    await fireEvent.mouseDown(input, { button: 0 });
    await fireEvent.mouseDown(input, { button: 2 });

    expect(emitted()["update:modelValue"]).toBeUndefined();
  });

  it("refuses modifiers when the field allows a single key only", async () => {
    const { input, emitted } = renderInput({ noModKeys: true });

    await fireEvent.mouseDown(input, { button: 4, shiftKey: true });

    expect(emitted()["update:modelValue"]).toBeUndefined();
  });
});
