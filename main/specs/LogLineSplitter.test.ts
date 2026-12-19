import { describe, expect, it } from "vitest";
import { LogLineSplitter } from "../src/host-files/LogLineSplitter";

const zoneLine =
  '2025/10/13 14:23:05 1218535593 2caa1a34 [DEBUG Client 29556] Generating level 79 area "MapRiverside" with seed 78916861';

describe("LogLineSplitter", () => {
  it("returns every complete line in a chunk", () => {
    const splitter = new LogLineSplitter();

    expect(splitter.push(Buffer.from("first\nsecond\n"))).toEqual([
      "first",
      "second",
    ]);
  });

  it("joins a line that is cut across two reads", () => {
    const splitter = new LogLineSplitter();
    const cutAt = zoneLine.indexOf("h seed");

    const firstRead = splitter.push(
      Buffer.from(`before\n${zoneLine.slice(0, cutAt)}`),
    );
    const secondRead = splitter.push(
      Buffer.from(`${zoneLine.slice(cutAt)}\nafter\n`),
    );

    expect(firstRead).toEqual(["before"]);
    expect(secondRead).toEqual([zoneLine, "after"]);
  });

  it("keeps a line spread over several reads", () => {
    const splitter = new LogLineSplitter();

    expect(splitter.push(Buffer.from("Gene"))).toEqual([]);
    expect(splitter.push(Buffer.from("rating level"))).toEqual([]);
    expect(splitter.push(Buffer.from(" 80\n"))).toEqual([
      "Generating level 80",
    ]);
  });

  it("does not break characters cut between reads", () => {
    const splitter = new LogLineSplitter();
    const bytes = Buffer.from("Mjölner\n");
    const insideTheUmlaut = 3;

    splitter.push(bytes.subarray(0, insideTheUmlaut));

    expect(splitter.push(bytes.subarray(insideTheUmlaut))).toEqual(["Mjölner"]);
  });

  it("forgets an unfinished line when reading starts over", () => {
    const splitter = new LogLineSplitter();
    splitter.push(Buffer.from("half a li"));

    splitter.reset();

    expect(splitter.push(Buffer.from("fresh\n"))).toEqual(["fresh"]);
  });

  it("drops carriage returns and empty lines", () => {
    const splitter = new LogLineSplitter();

    expect(splitter.push(Buffer.from("one\r\n\r\ntwo\r\n"))).toEqual([
      "one",
      "two",
    ]);
  });
});
