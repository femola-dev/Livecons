// Dev aid: write an HTML sheet with each path colour-coded for storyboard authoring.
// Usage: tsx scripts/curation/sheet.ts out.html "Interface/Eye Off" ...
import fs from 'fs';
import { getAllIcons } from '../../lib/db';
const [out, ...names] = process.argv.slice(2);
const icons = getAllIcons();
const C = ['#e6194b','#3cb44b','#4363d8','#f58231','#911eb4','#42d4f4','#f032e6','#9a6324','#808000','#000075','#469990','#aaffc3'];
let html = '<body style="font:12px sans-serif;display:flex;flex-wrap:wrap;gap:16px">';
for (const q of names) {
  const icon = icons.find(i => i.id === (q.split('/').length === 3 ? q : `livecons/${q}`));
  if (!icon) continue;
  for (const v of ['Lined','Filled'] as const) {
    const d = icon.variants[v]; if (!d) continue;
    const paths = d.paths.map((p,i)=>{const c=C[i%C.length];const s=p.stroke&&p.stroke!=='none';return `<path d="${p.d}" fill="${s&&(!p.fill||p.fill==='none')?'none':c}" fill-opacity="${s?1:0.55}" stroke="${s?c:'none'}" stroke-width="${p.strokeWidth??1.5}" stroke-linecap="round" stroke-linejoin="round"/>`}).join('');
    const legend = d.paths.map((p,i)=>`<span style="color:${C[i%C.length]}">${i}</span>`).join(' ');
    html += `<div><svg viewBox="${d.viewBox}" width="180" height="180" style="border:1px solid #ddd">${paths}</svg><div>${q} ${v[0]}</div><div>${legend}</div></div>`;
  }
}
fs.writeFileSync(out, html + '</body>');
