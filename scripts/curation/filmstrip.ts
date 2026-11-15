// Dev aid: render motion specs as deterministic filmstrips (static SVG frames), so a gesture
// can be judged frame by frame without depending on browser timing.
//
//   tsx scripts/curation/filmstrip.ts out.html [--variant Filled] [--step 80] "Interface/Upload" ...
//
// Reads the compiled per-property timing, so reference strips match the live gestures.
// Spring-only two-frame motions use an eased approximation for this static review aid.
import fs from 'fs';
import { getAllIcons } from '../../lib/db';
import { loadSpec } from '../../lib/motion/store';
import { REST, compilePart, partKeyframes } from '../../lib/motion/compile';
import { RECIPES, resolveParams } from '../../lib/motion/recipes';
import type { AnimProp, IconStyle, MotionPart } from '../../lib/motion/types';

const args = process.argv.slice(2);
const out = args.shift()!;
const opt = (k: string, d: string) => { const i = args.indexOf(k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const variant = opt('--variant', 'Lined') as IconStyle;
const step = Number(opt('--step', '80'));
const frames = Number(opt('--frames', '17'));

function bezier([x1, y1, x2, y2]: number[]) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  return (x: number) => { let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (sx(m) < x) lo = m; else hi = m; } return sy((lo + hi) / 2); };
}

function valueAt(part: MotionPart, prop: AnimProp, frames: number[], t: number): number {
  const active = compilePart(part)!.animate as Record<string, any>;
  const tr = active.transition[prop] ?? active.transition;
  const duration = tr.duration ?? tr.visualDuration ?? 0.5;
  const u = (t - part.delay) / duration;
  if (u <= 0) return frames[0];
  if (u >= 1) return frames.at(-1)!;
  const times: number[] = tr.times ?? frames.map((_, i) => i / (frames.length - 1));
  const end = times.findIndex(time => time > u);
  const i = end - 1;
  const curve = Array.isArray(tr.ease?.[0]) ? tr.ease[i] : tr.ease;
  const ease = bezier(curve ?? [0.45, 0, 0.55, 1]);
  return frames[i] + (frames[i + 1] - frames[i]) * ease((u - times[i]) / (times[i + 1] - times[i]));
}

function stateAt(part: MotionPart, t: number) {
  const kf = partKeyframes(part);
  const rest = { ...REST, ...(RECIPES[part.recipe].rest?.(resolveParams(part.recipe, part.params)) ?? {}) };
  const v = (p: AnimProp) => kf[p] ? valueAt(part, p, kf[p]!, t) : rest[p];
  const { x: ox, y: oy } = part.origin;
  const s = v('scale');
  const transform = `translate(${ox} ${oy}) translate(${v('x')} ${v('y')}) rotate(${v('rotate')}) scale(${s * v('scaleX')} ${s * v('scaleY')}) translate(${-ox} ${-oy})`;
  return { transform, opacity: v('opacity'), pathLength: v('pathLength'), pathOffset: v('pathOffset'), draws: !!kf.pathLength };
}

const icons = getAllIcons();
let html = `<body style="margin:0;padding:12px;font:11px ui-monospace,monospace;color:#111;background:#fff">`;
for (const q of args) {
  const icon = icons.find(i => i.id === (q.split('/').length === 3 ? q : `livecons/${q}`));
  const data = icon?.variants[variant];
  const spec = icon && loadSpec(icon.id, variant);
  if (!icon || !data || !spec) { html += `<div>${q}: missing</div>`; continue; }
  const root = spec.parts.find(p => p.pathIds === '*');
  const owner = new Map<string, MotionPart>();
  for (const p of spec.parts) if (p.pathIds !== '*') for (const id of p.pathIds) owner.set(id, p);
  const cells: string[] = [];
  for (let f = 0; f < frames; f++) {
    const t = (f * step) / 1000;
    const body = data.paths.map(path => {
      const part = owner.get(path.id);
      const st = part && stateAt(part, t);
      const draw = st ?? (root && RECIPES[root.recipe].pathLevel ? stateAt(root, t) : undefined);
      const stroke = path.stroke && path.stroke !== 'none';
      const dash = draw?.draws ? ` pathLength="1" stroke-dasharray="${Math.max(0, draw.pathLength)} 2" stroke-dashoffset="${-draw.pathOffset}"` : '';
      const el = `<path d="${path.d}" fill="${path.fill && path.fill !== 'none' ? path.fill : 'none'}" stroke="${stroke ? path.stroke : 'none'}" stroke-width="${path.strokeWidth ?? 1.5}" stroke-linecap="${path.strokeLinecap ?? 'round'}" stroke-linejoin="${path.strokeLinejoin ?? 'round'}" fill-rule="${path.fillRule ?? 'nonzero'}"${dash}/>`;
      return st ? `<g transform="${st.transform}" opacity="${st.opacity}">${el}</g>` : el;
    }).join('');
    const rs = root && stateAt(root, t);
    const inner = rs ? `<g transform="${rs.transform}" opacity="${rs.opacity}">${body}</g>` : body;
    cells.push(`<div style="position:relative;border:1px solid #eee"><svg viewBox="${data.viewBox}" width="64" height="64" style="overflow:visible;display:block">${inner}</svg><span style="position:absolute;left:2px;bottom:0;color:#c00;font-size:9px">${f * step}</span></div>`);
  }
  html += `<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px"><div style="width:140px">${icon.name}<br><span style="color:#888">${spec.parts.map(p => p.recipe).join('+')}</span></div>${cells.join('')}</div>`;
}
fs.writeFileSync(out, html + '</body>');
console.log(`Wrote ${out}`);
