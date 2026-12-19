import { readFile } from "node:fs/promises";
import path from "node:path";
import { PobWorker } from "./PobWorker";
import type { PobItemComparison, PobStatChange } from "../../../ipc/types";

const numberFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 1 });
const signedFormat = new Intl.NumberFormat("en", {
  maximumFractionDigits: 1,
  signDisplay: "always",
});

function printStatChanges(changes: PobStatChange[]) {
  for (const change of changes) {
    const marker = change.better ? "+" : "-";
    const percent =
      change.percent === undefined
        ? ""
        : ` (${signedFormat.format(change.percent)}%)`;
    const before = numberFormat.format(change.before).padStart(10);
    const after = numberFormat.format(change.after).padStart(10);
    console.log(
      `    ${marker} ${change.label.padEnd(28)} ${before} -> ${after}  ${signedFormat.format(change.diff)}${percent}`,
    );
  }
}

function printComparison({ item, slots }: PobItemComparison) {
  console.log(`  ${item.name} (${item.rarity})`);
  if (slots.length === 0)
    console.log("  no slot in this build accepts this item");
  for (const slot of slots) {
    console.log(`  ${slot.label}, replacing ${slot.replacing ?? "nothing"}:`);
    if (slot.player.length === 0) console.log("    no stat changes");
    printStatChanges(slot.player);
    if (slot.minion?.length) {
      console.log("    minion:");
      printStatChanges(slot.minion);
    }
  }
}

async function main() {
  const [buildPath, ...itemPaths] = process.argv.slice(2);
  if (!buildPath || itemPaths.length === 0) {
    console.error(
      "usage: npm run pob-compare -- <build.xml> <item.txt> [more items]",
    );
    process.exit(1);
  }

  const worker = new PobWorker(path.join(__dirname, "..", "..", "pob"));
  const startedAt = performance.now();
  const build = await worker.loadBuild(path.resolve(buildPath));
  console.log(`PoB ready in ${Math.round(performance.now() - startedAt)} ms`);
  console.log(
    `${build.name}: level ${build.level} ${build.ascendancy ?? build.className}, main skill ${build.mainSkill}`,
  );

  for (const itemPath of itemPaths) {
    console.log(`\n${itemPath}`);
    const comparedAt = performance.now();
    try {
      printComparison(
        await worker.compareItem(await readFile(itemPath, "utf8")),
      );
      console.log(
        `  compared in ${Math.round(performance.now() - comparedAt)} ms`,
      );
    } catch (error) {
      console.log(`  error: ${(error as Error).message}`);
    }
  }
  worker.stop();
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
