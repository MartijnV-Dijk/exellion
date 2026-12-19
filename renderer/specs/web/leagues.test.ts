import { describe, expect, it } from "vitest";
import { pickDefaultLeague } from "@/web/background/Leagues";

describe("pickDefaultLeague", () => {
  it("picks the current challenge league when the trade site lists it first", () => {
    expect(
      pickDefaultLeague([
        "Conquerors of Wraeclast",
        "HC Conquerors of Wraeclast",
        "Standard",
        "Hardcore",
      ]),
    ).toBe("Conquerors of Wraeclast");
  });

  it("picks the challenge league wherever it appears in the list", () => {
    expect(
      pickDefaultLeague([
        "Standard",
        "Hardcore",
        "Dawn of the Hunt",
        "HC Dawn of the Hunt",
      ]),
    ).toBe("Dawn of the Hunt");
  });

  it("skips solo self-found leagues", () => {
    expect(
      pickDefaultLeague(["SSF Dawn of the Hunt", "Dawn of the Hunt"]),
    ).toBe("Dawn of the Hunt");
  });

  it("falls back to Standard between leagues", () => {
    expect(pickDefaultLeague(["Hardcore", "Standard"])).toBe("Standard");
  });

  it("has nothing to pick from an empty list", () => {
    expect(pickDefaultLeague([])).toBeUndefined();
  });
});
