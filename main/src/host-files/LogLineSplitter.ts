const NEWLINE = 0x0a;

export class LogLineSplitter {
  private unfinishedLine = Buffer.alloc(0);

  push(chunk: Buffer): string[] {
    const bytes = this.unfinishedLine.length
      ? Buffer.concat([this.unfinishedLine, chunk])
      : chunk;
    const lastNewline = bytes.lastIndexOf(NEWLINE);
    this.unfinishedLine = Buffer.from(bytes.subarray(lastNewline + 1));
    if (lastNewline === -1) return [];
    return bytes
      .toString("utf8", 0, lastNewline)
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length);
  }

  reset() {
    this.unfinishedLine = Buffer.alloc(0);
  }
}
