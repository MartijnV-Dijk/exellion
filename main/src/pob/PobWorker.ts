import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createInterface } from "node:readline";
import path from "node:path";
import type { PobBuildSummary, PobItemComparison } from "../../../ipc/types";

interface LoadRequest {
  cmd: "load";
  buildPath: string;
}

interface CompareRequest {
  cmd: "compare";
  itemText: string;
}

interface EquipRequest {
  cmd: "equip";
  itemText: string;
  slot: string;
}

type WorkerRequest = LoadRequest | CompareRequest | EquipRequest;

type WorkerResult<Request extends WorkerRequest> =
  Request extends CompareRequest
    ? PobItemComparison
    : { build: PobBuildSummary };

type WorkerResponse =
  | { id: number; ok: true }
  | { id: number; ok: false; error: string };

type StartupMessage = { ready: true } | { ready: false; error: string };

interface PendingRequest {
  owner: ChildProcessWithoutNullStreams;
  resolve: (response: unknown) => void;
  reject: (error: Error) => void;
}

export class PobWorker {
  private workerProcess: ChildProcessWithoutNullStreams | null = null;
  private started: Promise<void> | null = null;
  private nextRequestId = 1;
  private readonly pendingRequests = new Map<number, PendingRequest>();
  private buildPath: string | null = null;
  private equipsSinceLoad: EquipRequest[] = [];

  constructor(private readonly pobDir: string) {}

  async loadBuild(buildPath: string): Promise<PobBuildSummary> {
    this.buildPath = buildPath;
    this.equipsSinceLoad = [];
    this.started ??= this.spawnWorker();
    await this.started;
    const { build } = await this.send({ cmd: "load", buildPath });
    return build;
  }

  async compareItem(itemText: string): Promise<PobItemComparison> {
    await this.ensureRunning();
    const { item, slots } = await this.send({ cmd: "compare", itemText });
    return { item, slots };
  }

  async equipItem(itemText: string, slot: string): Promise<PobBuildSummary> {
    await this.ensureRunning();
    const equip: EquipRequest = { cmd: "equip", itemText, slot };
    const { build } = await this.send(equip);
    this.equipsSinceLoad.push(equip);
    return build;
  }

  private async ensureRunning() {
    this.started ??= this.restartWithLastBuild();
    await this.started;
  }

  stop() {
    this.workerProcess?.stdin.end();
    this.workerProcess = null;
    this.started = null;
  }

  private async restartWithLastBuild() {
    await this.spawnWorker();
    if (!this.buildPath) return;
    await this.send({ cmd: "load", buildPath: this.buildPath });
    for (const equip of this.equipsSinceLoad) {
      await this.send(equip);
    }
  }

  private async spawnWorker(): Promise<void> {
    const workerProcess = spawn(
      path.join(this.pobDir, "bin", "luajit.exe"),
      [path.join(this.pobDir, "worker.lua")],
      { cwd: path.join(this.pobDir, "PathOfBuilding-PoE2", "src") },
    );
    this.workerProcess = workerProcess;
    workerProcess.stderr.resume();

    await new Promise<void>((resolve, reject) => {
      createInterface({ input: workerProcess.stdout }).on("line", (line) => {
        const message = JSON.parse(line) as StartupMessage | WorkerResponse;
        if ("id" in message) {
          this.settle(message);
        } else if (message.ready) {
          resolve();
        } else {
          reject(
            new Error(`Path of Building failed to start: ${message.error}`),
          );
        }
      });

      workerProcess.on("error", (error) => {
        this.forget(workerProcess);
        reject(new Error(`Could not start Path of Building: ${error.message}`));
      });

      workerProcess.on("exit", (code) => {
        const exitError = new Error(
          `Path of Building stopped (exit code ${code})`,
        );
        reject(exitError);
        for (const [id, pending] of this.pendingRequests) {
          if (pending.owner !== workerProcess) continue;
          pending.reject(exitError);
          this.pendingRequests.delete(id);
        }
        this.forget(workerProcess);
      });
    });
  }

  private forget(workerProcess: ChildProcessWithoutNullStreams) {
    if (this.workerProcess !== workerProcess) return;
    this.workerProcess = null;
    this.started = null;
  }

  private settle(response: WorkerResponse) {
    const pending = this.pendingRequests.get(response.id);
    if (!pending) return;
    this.pendingRequests.delete(response.id);
    if (response.ok) pending.resolve(response);
    else pending.reject(new Error(response.error));
  }

  private async send<Request extends WorkerRequest>(
    request: Request,
  ): Promise<WorkerResult<Request>> {
    const workerProcess = this.workerProcess;
    if (!workerProcess) {
      throw new Error("Path of Building is not running");
    }
    const id = this.nextRequestId++;
    return await new Promise((resolve, reject) => {
      this.pendingRequests.set(id, {
        owner: workerProcess,
        resolve: (response) => {
          resolve(response as WorkerResult<Request>);
        },
        reject,
      });
      workerProcess.stdin.write(`${JSON.stringify({ ...request, id })}\n`);
    });
  }
}
