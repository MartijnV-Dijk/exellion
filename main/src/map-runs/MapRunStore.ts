import path from "node:path";
import type { Server } from "node:http";
import {
  appendFile,
  mkdir,
  readFile,
  rename,
  writeFile,
} from "node:fs/promises";
import { app } from "electron";
import type { ServerEvents } from "../server";
import type { Logger } from "../RemoteLogger";
import type { MapRun } from "../../../ipc/types";
import { keepAddedDetails } from "./keep-added-details";

const MAX_LINES_PER_RUN_BEFORE_COMPACTING = 3;

function isMapRun(value: unknown): value is MapRun {
  const run = value as MapRun;
  return (
    typeof run?.id === "string" &&
    typeof run.areaId === "string" &&
    typeof run.startedAt === "number" &&
    typeof run.activeMs === "number" &&
    typeof run.finished === "boolean" &&
    Array.isArray(run.sideAreas)
  );
}

export class MapRunStore {
  private readonly serializedRunById = new Map<string, string>();
  private writeQueue = Promise.resolve();

  private constructor(
    private readonly filePath: string,
    private readonly server: ServerEvents,
    private readonly logger: Logger,
  ) {}

  static async create(
    httpServer: Server,
    server: ServerEvents,
    logger: Logger,
  ) {
    const store = new MapRunStore(
      path.join(app.getPath("userData"), "apt-data", "map-runs.ndjson"),
      server,
      logger,
    );
    await store.load();
    httpServer.addListener("request", (req, res) => {
      if (req.method !== "GET" || req.url !== "/map-runs") return;
      res.setHeader("content-type", "application/json");
      res.end(store.runsAsJsonArray());
    });
    server.onEventAnyClient("CLIENT->MAIN::map-run", ({ run }) => {
      store.record(run);
    });
    return store;
  }

  private async load() {
    let contents: string;
    try {
      contents = await readFile(this.filePath, "utf8");
    } catch {
      return;
    }
    const lines = contents.split("\n").filter((line) => line.length);
    for (const line of lines) {
      try {
        const run: unknown = JSON.parse(line);
        if (isMapRun(run)) this.serializedRunById.set(run.id, line);
      } catch {
        this.logger.write("warn [MapRunStore] Skipped a damaged line");
      }
    }
    if (
      lines.length >
      this.serializedRunById.size * MAX_LINES_PER_RUN_BEFORE_COMPACTING
    ) {
      await this.compact();
    }
  }

  private async compact() {
    const temporaryPath = `${this.filePath}.tmp`;
    await writeFile(temporaryPath, this.allLines());
    await rename(temporaryPath, this.filePath);
  }

  private allLines() {
    return [...this.serializedRunById.values()]
      .map((line) => `${line}\n`)
      .join("");
  }

  private runsAsJsonArray() {
    return `[${[...this.serializedRunById.values()].join(",")}]`;
  }

  private record(incoming: unknown) {
    if (!isMapRun(incoming)) return;
    const storedLine = this.serializedRunById.get(incoming.id);
    const run = keepAddedDetails(
      incoming,
      storedLine ? (JSON.parse(storedLine) as MapRun) : undefined,
    );
    const serialized = JSON.stringify(run);
    if (this.serializedRunById.get(run.id) === serialized) return;
    this.serializedRunById.set(run.id, serialized);
    this.writeQueue = this.writeQueue
      .then(async () => {
        await mkdir(path.dirname(this.filePath), { recursive: true });
        await appendFile(this.filePath, `${serialized}\n`);
      })
      .catch((error: Error) => {
        this.logger.write(
          `error [MapRunStore] Could not save a run: ${error.message}`,
        );
      });
    this.server.sendEventTo("broadcast", {
      name: "MAIN->CLIENT::map-run",
      payload: { run },
    });
  }
}
