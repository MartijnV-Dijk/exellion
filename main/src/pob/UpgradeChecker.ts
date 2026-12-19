import path from "node:path";
import { app } from "electron";
import type { ServerEvents } from "../server";
import type { Logger } from "../RemoteLogger";
import { PobWorker } from "./PobWorker";

function resolvePobDir() {
  return app.isPackaged
    ? path.join(process.resourcesPath, "pob")
    : path.join(app.getAppPath(), "..", "pob");
}

export class UpgradeChecker {
  private readonly worker = new PobWorker(resolvePobDir());
  private buildPath: string | null = null;

  constructor(
    private readonly server: ServerEvents,
    private readonly logger: Logger,
  ) {
    server.onEventAnyClient(
      "CLIENT->MAIN::pob-compare",
      ({ requestId, itemText }) => {
        void this.compare(requestId, itemText);
      },
    );
  }

  async useBuild(buildPath: string | null) {
    if (buildPath === this.buildPath) return;
    this.buildPath = buildPath;
    if (!buildPath) {
      this.worker.stop();
      return;
    }
    try {
      const build = await this.worker.loadBuild(buildPath);
      this.logger.write(
        `info [PoB] Loaded "${build.name}": level ${build.level} ${build.ascendancy ?? build.className}, main skill ${build.mainSkill ?? "none"}`,
      );
    } catch (error) {
      this.logger.write(
        `error [PoB] Could not load ${buildPath}: ${(error as Error).message}`,
      );
    }
  }

  private async compare(requestId: string, itemText: string) {
    if (!this.buildPath) {
      this.sendFailure(
        requestId,
        "No Path of Building build selected in settings",
      );
      return;
    }
    try {
      const comparison = await this.worker.compareItem(itemText);
      this.server.sendEventTo("broadcast", {
        name: "MAIN->CLIENT::pob-comparison",
        payload: { requestId, ok: true, comparison },
      });
    } catch (error) {
      this.sendFailure(requestId, (error as Error).message);
    }
  }

  private sendFailure(requestId: string, error: string) {
    this.server.sendEventTo("broadcast", {
      name: "MAIN->CLIENT::pob-comparison",
      payload: { requestId, ok: false, error },
    });
  }
}
