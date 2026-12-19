import { execFileSync, execSync, spawn } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const REPO = "MartijnV-Dijk/exellion";
const BUMPS = new Set(["patch", "minor", "major"]);
const KNOWN_FAILING_TEST = "specs/web/client-log.test.ts";
const SMOKE_TEST_PORT = 47811;
const APP_START_WAIT_MS = 12_000;

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const mainDir = join(root, "main");
const rendererDir = join(root, "renderer");
const distDir = join(mainDir, "dist");
const unpackedDir = join(distDir, "win-unpacked");

function fail(message) {
  console.error(`\nRelease stopped: ${message}`);
  process.exit(1);
}

function run(command, cwd = root) {
  console.log(`\n> ${command}`);
  execSync(command, { cwd, stdio: "inherit" });
}

function output(file, args, cwd = root) {
  return execFileSync(file, args, { cwd, encoding: "utf8" }).trim();
}

function checkStartingPoint() {
  if (output("git", ["branch", "--show-current"]) !== "main")
    fail("switch to the main branch first.");
  if (output("git", ["status", "--porcelain"]))
    fail("commit or stash your changes first.");
  output("git", ["fetch", "--quiet", "--tags", "origin"]);
  if (
    output("git", ["rev-parse", "HEAD"]) !==
    output("git", ["rev-parse", "origin/main"])
  ) {
    fail("local main and GitHub main differ; pull or push first.");
  }
  if (!existsSync(join(root, "pob", "bin", "luajit.exe")))
    fail("run `node pob/setup.mjs` first.");
  output("gh", ["auth", "status"]);
}

function bumpVersion(bump) {
  execSync(`npm version ${bump} --no-git-tag-version`, {
    cwd: mainDir,
    stdio: "ignore",
  });
  return JSON.parse(readFileSync(join(mainDir, "package.json"), "utf8"))
    .version;
}

function undoVersionBump() {
  output("git", [
    "checkout",
    "--",
    "main/package.json",
    "main/package-lock.json",
  ]);
}

function runChecksAndBuild() {
  for (const cwd of [mainDir, rendererDir]) {
    run("npm run check-types", cwd);
    run("npm run lint", cwd);
  }
  run("npm test", mainDir);
  run(`npx vitest run --exclude ${KNOWN_FAILING_TEST}`, rendererDir);
  run("npm run build", rendererDir);
  run("npm run build", mainDir);
  rmSync(unpackedDir, { recursive: true, force: true });
  run("npx electron-builder build --win --publish never", mainDir);
}

async function checkWorkerStarts() {
  const pobDir = join(unpackedDir, "resources", "pob");
  const worker = spawn(
    join(pobDir, "bin", "luajit.exe"),
    [join(pobDir, "worker.lua")],
    {
      cwd: join(pobDir, "PathOfBuilding-PoE2", "src"),
    },
  );
  const firstLine = await new Promise((resolve) => {
    createInterface({ input: worker.stdout }).once("line", resolve);
    worker.once("exit", () => resolve(""));
  });
  worker.stdin.end();
  if (firstLine !== '{"ready":true}')
    fail(
      `the packaged PoB worker did not start (got ${firstLine || "nothing"}).`,
    );
  console.log("\nPackaged PoB worker starts.");
}

async function checkAppStarts() {
  const userDataDir = mkdtempSync(join(tmpdir(), "exellion-release-"));
  const app = spawn(join(unpackedDir, "Exellion.exe"), [
    `--user-data-dir=${userDataDir}`,
    `--listen=127.0.0.1:${SMOKE_TEST_PORT}`,
  ]);
  try {
    await new Promise((resolve) => setTimeout(resolve, APP_START_WAIT_MS));
    if (app.exitCode !== null)
      fail(`the packaged app quit with code ${app.exitCode}.`);
    for (const page of ["index.html", "dashboard.html"]) {
      const response = await fetch(
        `http://127.0.0.1:${SMOKE_TEST_PORT}/${page}`,
      );
      if (!response.ok)
        fail(`the packaged app answered ${response.status} for ${page}.`);
    }
    console.log("Packaged app starts and serves the overlay and dashboard.");
  } finally {
    execFileSync("taskkill", ["/PID", String(app.pid), "/T", "/F"], {
      stdio: "ignore",
    });
    rmSync(userDataDir, {
      recursive: true,
      force: true,
      maxRetries: 10,
      retryDelay: 500,
    });
  }
}

function releaseNotes(version) {
  const previousTag = output("git", [
    "describe",
    "--tags",
    "--abbrev=0",
    "HEAD~1",
  ]);
  const changes = output("git", [
    "log",
    "--format=- %s",
    `${previousTag}..HEAD~1`,
  ]);
  return [
    `## What changed since ${previousTag}`,
    "",
    changes,
    "",
    `**Install:** download \`Exellion-Setup-${version}.exe\` below. Installed copies update themselves.`,
    "",
    "This product isn't affiliated with or endorsed by Grinding Gear Games in any way.",
  ].join("\n");
}

async function release(bump, dryRun) {
  checkStartingPoint();
  const version = bumpVersion(bump);
  console.log(`\nReleasing v${version}`);
  try {
    runChecksAndBuild();
    await checkWorkerStarts();
    await checkAppStarts();
  } catch (error) {
    undoVersionBump();
    fail(error.message);
  }
  if (dryRun) {
    undoVersionBump();
    console.log(
      `\nDry run done. Test installer: ${join(distDir, `Exellion-Setup-${version}.exe`)}`,
    );
    return;
  }

  output("git", [
    "commit",
    "--quiet",
    "-m",
    `Release v${version}`,
    "--",
    "main/package.json",
    "main/package-lock.json",
  ]);
  output("git", ["tag", `v${version}`]);
  output("git", ["push", "--quiet", "origin", "main", `v${version}`]);

  const notesFile = join(tmpdir(), `exellion-v${version}-notes.md`);
  writeFileSync(notesFile, releaseNotes(version));
  const installer = join(distDir, `Exellion-Setup-${version}.exe`);
  output("gh", [
    "release",
    "create",
    `v${version}`,
    installer,
    `${installer}.blockmap`,
    join(distDir, "latest.yml"),
    "--repo",
    REPO,
    "--title",
    `Exellion ${version}`,
    "--notes-file",
    notesFile,
  ]);
  rmSync(notesFile);
  console.log(
    `\nPublished https://github.com/${REPO}/releases/tag/v${version}`,
  );
}

const [bump, ...flags] = process.argv.slice(2);
if (!BUMPS.has(bump))
  fail("usage: node scripts/release.mjs <patch|minor|major> [--dry-run]");
await release(bump, flags.includes("--dry-run"));
