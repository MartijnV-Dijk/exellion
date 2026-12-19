import path from "node:path";
import { watch, type FSWatcher } from "node:fs";
import { stat } from "node:fs/promises";
import { app } from "electron";
import type { ServerEvents } from "../server";
import type { Logger } from "../RemoteLogger";
import type { IpcEventPayload, PobBuildStatus } from "../../../ipc/types";
import { PobWorker } from "./PobWorker";

type CompareRequest = IpcEventPayload<"CLIENT->MAIN::pob-compare">;

const RELOAD_DELAY_MS = 500;

function resolvePobDir() {
  return app.isPackaged
    ? path.join(process.resourcesPath, "pob")
    : path.join(app.getAppPath(), "..", "pob");
}

// Any local program can reach the event socket, so a network path here could make
// Windows authenticate against a remote share. Only plain drive-letter paths are accepted.
function isLocalBuildFile(buildPath: string) {
  return (
    /^[a-zA-Z]:[\\/]/.test(buildPath) &&
    path.extname(buildPath).toLowerCase() === ".xml"
  );
}

export class UpgradeChecker {
  private readonly worker = new PobWorker(resolvePobDir());
  private buildPath: string | null = null;
  private buildStatus: PobBuildStatus | null = null;
  private buildWatcher: FSWatcher | null = null;
  private reloadTimer: NodeJS.Timeout | undefined;

  constructor(
    private readonly server: ServerEvents,
    private readonly logger: Logger,
  ) {
    server.onEventAnyClient("CLIENT->MAIN::pob-compare", (request) => {
      void this.compare(request);
    });
  }

  async useBuild(buildPath: string | null) {
    if (buildPath === this.buildPath) return;
    this.buildPath = buildPath;
    this.buildStatus = null;
    this.buildWatcher?.close();
    this.buildWatcher = null;
    if (!buildPath) {
      this.worker.stop();
      return;
    }
    if (!isLocalBuildFile(buildPath)) {
      this.worker.stop();
      this.logger.write(
        `error [PoB] Ignored build path "${buildPath}": it must be a local .xml file`,
      );
      return;
    }
    this.watchBuildFile(buildPath);
    await this.reloadBuild();
  }

  private watchBuildFile(buildPath: string) {
    const fileName = path.basename(buildPath);
    this.buildWatcher = watch(
      path.dirname(buildPath),
      (_event, changedFile) => {
        if (changedFile !== fileName) return;
        clearTimeout(this.reloadTimer);
        this.reloadTimer = setTimeout(() => {
          void this.reloadBuild();
        }, RELOAD_DELAY_MS);
      },
    );
  }

  private async reloadBuild() {
    const buildPath = this.buildPath;
    if (!buildPath) return;
    try {
      const { mtimeMs } = await stat(buildPath);
      const build = await this.worker.loadBuild(buildPath);
      this.buildStatus = {
        name: build.name,
        savedAt: mtimeMs,
        equippedSinceSave: [],
      };
      this.logger.write(
        `info [PoB] Loaded "${build.name}": level ${build.level} ${build.ascendancy ?? build.className}, main skill ${build.mainSkill ?? "none"}`,
      );
    } catch (error) {
      this.buildStatus = null;
      this.logger.write(
        `error [PoB] Could not load ${buildPath}: ${(error as Error).message}`,
      );
    }
  }

  private async compare({
    requestId,
    itemText,
    beforeCompare,
  }: CompareRequest) {
    try {
      if (beforeCompare?.action === "reload-build") {
        await this.reloadBuild();
      }
      if (!this.buildStatus) {
        throw new Error(
          "No Path of Building build loaded, check the build file in settings",
        );
      }
      if (beforeCompare?.action === "equip") {
        await this.worker.equipItem(itemText, beforeCompare.slot);
      }
      const comparison = await this.worker.compareItem(itemText);
      if (beforeCompare?.action === "equip") {
        this.buildStatus.equippedSinceSave.push({
          slot: beforeCompare.slot,
          itemName: comparison.item.name,
        });
      }
      this.server.sendEventTo("broadcast", {
        name: "MAIN->CLIENT::pob-comparison",
        payload: { requestId, ok: true, comparison, build: this.buildStatus },
      });
    } catch (error) {
      this.server.sendEventTo("broadcast", {
        name: "MAIN->CLIENT::pob-comparison",
        payload: { requestId, ok: false, error: (error as Error).message },
      });
    }
  }
}
