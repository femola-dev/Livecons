// Dev aid: print per-path geometry for storyboard authoring.
// Usage: tsx scripts/curation/inspect.ts "Interface/Eye Off" "Weather/Moon"
import { getAllIcons } from '../../lib/db';
import { measurePath } from '../../lib/motion/geometry';
const icons = getAllIcons();
for (const q of process.argv.slice(2)) {
  const icon = icons.find(i => i.id === (q.split('/').length === 3 ? q : `livecons/${q}`));
  if (!icon) { console.log('missing', q); continue; }
  for (const v of ['Lined', 'Filled'] as const) {
    const data = icon.variants[v];
    if (!data) continue;
    console.log(`\n${q} ${v}`);
    for (const p of data.paths) {
      const g = measurePath(p.id, p.d);
      const b = g.bounds;
      const kind = p.stroke && p.stroke !== 'none' ? 'S' : 'F';
      console.log(`  ${p.id.padEnd(8)} ${kind} x ${b.minX.toFixed(1)}–${b.maxX.toFixed(1)} y ${b.minY.toFixed(1)}–${b.maxY.toFixed(1)}  d=${p.d.length}`);
    }
  }
}
