// Apply authored storyboards to the entire pack. Existing custom/reviewed work is
// preserved byte-for-byte. Re-running this command never resets owner edits.
//
//   npm run motion:curate             write storyboards for icons that have no spec yet (or auto)
//   npm run motion:curate -- --refresh   also re-author untouched curated specs whose storyboard changed
//   add --dry to either to report without writing
//
// "Untouched" means: status custom, source curated:*, and not saved since the last curate run
// (tracked in scripts/curation/last-run.json). Anything approved or saved from the review page
// has a newer updatedAt or a reviewed status, so it is never overwritten.
import fs from 'fs';
import path from 'path';
import { getAllIcons } from '../lib/db';
import { sameMotion } from '../lib/motion/dial';
import { loadSpec, saveSpec } from '../lib/motion/store';
import type { IconStyle, MotionSpec } from '../lib/motion/types';
import { authorSpec, storyboards } from './curation/author';

const dry = process.argv.includes('--dry');
const refresh = process.argv.includes('--refresh');
const STAMP = path.join(__dirname, 'curation', 'last-run.json');
const lastRun: string | null = fs.existsSync(STAMP) ? JSON.parse(fs.readFileSync(STAMP, 'utf-8')).at : null;

const icons = getAllIcons().filter((icon) => icon.library === "livecons");
const known = new Set(icons.map(icon=>icon.id));
for (const id of storyboards.keys()) if (!known.has(id)) throw new Error(`Storyboard has no artwork: ${id}`);

const untouched = (spec: MotionSpec) =>
  spec.status === 'custom' && !!spec.source?.startsWith('curated:') && !!lastRun && spec.updatedAt <= lastRun;
const differs = (a: MotionSpec, b: MotionSpec) =>
  a.trigger !== b.trigger || a.loopDelay !== b.loopDelay || a.source !== b.source || a.intent !== b.intent || !sameMotion(a, b);

let written = 0, refreshed = 0, preserved = 0;
const categories: Record<string, number> = {};
const pending: MotionSpec[] = [];
const changed: string[] = [];
for (const icon of icons) {
  for (const variant of ['Lined','Filled'] as IconStyle[]) {
    if (!icon.variants[variant]) continue;
    // Validate every storyboard, including the original examples.
    const authored = authorSpec(icon,variant);
    const existing = loadSpec(icon.id,variant);
    if (existing && existing.status !== 'auto') {
      if (refresh && untouched(existing) && differs(existing, authored)) {
        pending.push(authored); refreshed++; changed.push(`${icon.id} ${variant}`);
      } else preserved++;
      continue;
    }
    pending.push(authored);
    categories[icon.category]=(categories[icon.category]??0)+1;
    written++;
  }
}
if (refresh && !lastRun) console.warn('No last-run stamp: refresh cannot tell untouched specs from owner edits, so nothing was refreshed.');
// Nothing is written until the entire catalog has materialized successfully.
if (!dry) {
  for (const spec of pending) saveSpec(spec);
  fs.writeFileSync(STAMP, JSON.stringify({ at: new Date().toISOString() }, null, 2) + '\n');
}
console.log(`${dry ? 'Would author' : 'Authored'} ${written} new variants, ${dry ? 'would refresh' : 'refreshed'} ${refreshed}; preserved ${preserved}. ${storyboards.size} explicit icon storyboards.`);
if (changed.length) console.log(changed.join('\n'));
if (Object.keys(categories).length) console.log(categories);
