// Writes auto MotionSpecs into db/motion/, never overwriting reviewed or custom specs (--dry to preview).

import { getAllIcons } from "../lib/db";
import { autoSpec } from "../lib/motion/assign";
import { loadSpec, saveSpec } from "../lib/motion/store";
import type { IconStyle } from "../lib/motion/types";

const dry = process.argv.includes("--dry");
const STYLES: IconStyle[] = ["Lined", "Filled"];

const bySource = new Map<string, number>();
let written = 0;
let kept = 0;

for (const icon of getAllIcons()) {
  for (const variant of STYLES) {
    const data = icon.variants[variant];
    if (!data) continue;
    const existing = loadSpec(icon.id, variant);
    if (existing && existing.status !== "auto") {
      kept++;
      continue;
    }
    const spec = autoSpec({
      id: icon.id,
      name: icon.name,
      category: icon.category,
      variant,
      paths: data.paths,
    });
    bySource.set(spec.source!, (bySource.get(spec.source!) ?? 0) + 1);
    if (!dry) saveSpec(spec);
    written++;
  }
}

const rows = Array.from(bySource.entries()).sort((a, b) => b[1] - a[1]);
console.log(`${dry ? "Would write" : "Wrote"} ${written} auto specs, kept ${kept} reviewed/custom.`);
for (const [source, n] of rows) console.log(`  ${String(n).padStart(4)}  ${source}`);
