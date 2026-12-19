import { describe, expect, it } from "vitest";
import { isMouseHotkey, mouseButtonToHotkey } from "../../ipc/KeyToCode";

describe("mouseButtonToHotkey", () => {
  it("names the two side buttons", () => {
    expect(mouseButtonToHotkey(4, false, false, false)).toBe("Mouse4");
    expect(mouseButtonToHotkey(5, false, false, false)).toBe("Mouse5");
  });

  it("adds held modifier keys in the usual order", () => {
    expect(mouseButtonToHotkey(5, true, true, false)).toBe(
      "Ctrl + Shift + Mouse5",
    );
    expect(mouseButtonToHotkey(4, false, false, true)).toBe("Alt + Mouse4");
  });

  it("ignores the left, right and middle buttons", () => {
    expect(mouseButtonToHotkey(1, false, false, false)).toBeNull();
    expect(mouseButtonToHotkey(2, false, false, false)).toBeNull();
    expect(mouseButtonToHotkey(3, false, false, false)).toBeNull();
  });
});

describe("isMouseHotkey", () => {
  it("tells mouse hotkeys from keyboard ones", () => {
    expect(isMouseHotkey("Ctrl + Mouse5")).toBe(true);
    expect(isMouseHotkey("Alt + D")).toBe(false);
  });
});
