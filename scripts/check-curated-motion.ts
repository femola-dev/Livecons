import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import ts from 'typescript';
import { getAllIcons } from '../lib/db';
import { loadSpec } from '../lib/motion/store';
import { dialValuesToSpec, sameMotion, specToDialConfig } from '../lib/motion/dial';
import { REST, compilePart, partKeyframes } from '../lib/motion/compile';
import { RECIPES, defaultParams, resolveParams } from '../lib/motion/recipes';
import { generateSpecComponent } from '../lib/codegen/spec';
import { authorSpec, storyboards } from './curation/author';
import type { IconStyle, MotionSpec } from '../lib/motion/types';

const icons = getAllIcons();
assert.equal(storyboards.size,icons.length,'Every icon has an explicit storyboard');
let variants = 0, partCount = 0, curated = 0, originals = 0;
const signatures = new Set<string>();
const categories: Record<string,number> = {};
for (const icon of icons) for (const variant of ['Lined','Filled'] as IconStyle[]) {
  const data = icon.variants[variant];
  if (!data) continue;
  const label = `${icon.id} ${variant}`;
  const spec = loadSpec(icon.id,variant);
  assert.ok(spec,`${label}: missing motion`);
  assert.equal(spec.iconId,icon.id,label);
  assert.equal(spec.variant,variant,label);
  assert.notEqual(spec.status,'auto',`${label}: still an automatic fallback`);
  const authored = authorSpec(icon,variant); // No unused/stale path groups in the source catalog.
  if (spec.source?.startsWith('curated:')) {
    curated++;
    assert.ok(spec.intent,`${label}: missing intent`);
    // Detect drift between the checked-in defaults and their editable storyboards.
    // Owner edits are allowed, so this only applies to the initial authored revision.
    if (process.argv.includes('--catalog-parity')) {
      assert.deepEqual(spec.parts,authored.parts,`${label}: differs from storyboard`);
    }
  } else originals++;
  assert.ok(spec.parts.length,label);
  assert.ok(spec.parts.filter(p=>p.pathIds==='*').length <= 1,`${label}: competing root transforms`);
  const ids = new Set(data.paths.map(p=>p.id));
  const claimed = new Set<string>();
  const partIds = new Set<string>();
  const partLabels = new Set<string>();
  for (const part of spec.parts) {
    assert.ok(!partLabels.has(part.label),`${label}: duplicate panel folder ${part.label}`); partLabels.add(part.label);
    assert.ok(!partIds.has(part.id),`${label}: duplicate part ID`); partIds.add(part.id);
    if (part.pathIds !== '*') {
      assert.ok(part.pathIds.length,`${label}: empty path group`);
      for (const id of part.pathIds) {
        assert.ok(ids.has(id),`${label}: unknown path ${id}`);
        assert.ok(!claimed.has(id),`${label}: path ${id} rendered twice`);
        claimed.add(id);
      }
    }
    assert.ok(Number.isFinite(part.origin.x) && Number.isFinite(part.origin.y),`${label}: invalid pivot`);
    assert.ok(part.delay >= 0 && part.delay <= 0.4,`${label}: excessive stagger`);
    const resolved = resolveParams(part.recipe, part.params);
    for (const [key,def] of Object.entries(RECIPES[part.recipe].params)) {
      const value = resolved[key];
      if (def.kind === 'number') assert.ok(typeof value === 'number' && Number.isFinite(value) && value >= def.min && value <= def.max,`${label}: invalid ${key} ${value}`);
      if (def.kind === 'select') assert.ok(def.options.includes(String(value)),`${label}: invalid ${key}`);
      if (def.kind === 'toggle') assert.equal(typeof value,'boolean',`${label}: invalid ${key}`);
    }
    if (part.recipe === 'draw') {
      const target = part.pathIds === '*' ? data.paths : data.paths.filter(p=>part.pathIds.includes(p.id));
      assert.ok(target.every(p=>p.stroke && p.stroke !== 'none' && (!p.fill || p.fill === 'none')),`${label}: drawing filled artwork`);
    }
    for (const frames of Object.values(partKeyframes(part))) assert.ok(frames.every(Number.isFinite),`${label}: non-finite keyframes`);
    const compiled = compilePart(part,{loop:spec.trigger === 'loop',loopDelay:spec.loopDelay})!;
    const slow = compilePart(part,{playbackRate:0.1})!;
    const active = compiled.animate as Record<string,any>;
    const slowActive = slow.animate as Record<string,any>;
    for (const key of Object.keys(partKeyframes(part))) assert.deepEqual(active[key],slowActive[key],`${label}: speed changes geometry`);
    const duration = active.transition.duration ?? active.transition.visualDuration;
    const slowDuration = slowActive.transition.duration ?? slowActive.transition.visualDuration;
    if (duration) assert.ok(Math.abs(slowDuration-duration*10)<0.00001,`${label}: slow playback timing`);
    const reduced = compilePart(part,{reducedMotion:true,loop:true})!;
    assert.deepEqual(Object.keys(reduced.animate!).sort(),['opacity','transition'],`${label}: reduced motion moves geometry`);
    assert.equal((reduced.animate as Record<string,any>).transition.repeat,undefined,`${label}: reduced motion loops`);
    partCount++;
  }
  const code = generateSpecComponent(icon,variant,spec);
  assert.match(code,/useReducedMotion/);
  assert.match(code,/reducedMotion \? REDUCED_MOTION_VARIANTS/);
  const result = ts.transpileModule(code,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX},reportDiagnostics:true});
  assert.equal(result.diagnostics?.length,0,`${label}: invalid exported TSX`);
  // Each original path must appear exactly once in the standalone export.
  const rendered = [...code.matchAll(/\bd="([^"]+)"/g)].map(m=>m[1]).sort();
  assert.deepEqual(rendered,data.paths.map(p=>p.d).sort(),`${label}: exported artwork mismatch`);
  signatures.add(crypto.createHash('sha256').update(JSON.stringify(spec.parts.map(({id,label,...p})=>p))).digest('hex'));
  variants++;
  categories[icon.category]=(categories[icon.category]??0)+1;
}
// Every recipe, classic and expressive, leaves and returns to its rest pose.
for (const [id,recipe] of Object.entries(RECIPES)) for (const expressive of [false,true]) for (const mode of ['bounce','through']) {
  const params = { ...defaultParams(id as any), expressive, mode };
  const rest = { ...REST, ...(recipe.rest?.(params) ?? {}) } as Record<string,number>;
  for (const [prop,frames] of Object.entries(recipe.build(params))) {
    // Expressive gestures start from the resting pose (classic draw/drop deliberately start hidden).
    if (expressive && 'expressive' in recipe.params) assert.ok(Math.abs(frames[0]-REST[prop as keyof typeof REST])<1e-9,`${id} ${prop}: starts away from rest`);
    if (!recipe.hold) assert.ok(Math.abs(frames.at(-1)!-rest[prop])<1e-9,`${id} ${prop} (expressive=${expressive}): ends away from rest`);
  }
}
// Guard the semantic mistakes that motivated bespoke choreography.
const get = (category:string,name:string,variant:IconStyle='Lined')=>loadSpec(`livecons/${category}/${name}`,variant)!;
assert.equal(get('Interface','Rocket').parts[0].params.direction,'up');
assert.equal(get('Interface','Login').parts[0].params.direction,'left');
assert.equal(get('Interface','Logout').parts[0].params.direction,'right');
assert.ok(get('Food','Burger').parts.every(p=>p.recipe !== 'draw'));
assert.deepEqual(get('Interface','Settings Slider').parts.map(p=>p.pathIds),[['path-2'],['path-5'],['path-8']]);
assert.equal(get('Devices','Wi-Fi').parts.length,3,'Wi-Fi frame stays stationary');
for (const variant of ['Lined','Filled'] as IconStyle[]) {
  const s=get('Finance','Candlesticks Chart Up',variant);
  assert.equal(s.parts.length,3,'One complete group per candlestick');
}
// Regression: a rounded panel snapshot must not rewrite unrelated precise artwork.
const truck = get('Ecommerce','Delivery Truck');
const panelSnapshot = { Trigger:'hover', 'Loop pause':0.9, 'Forward roll': { Motion:'nudge', Distance:1, Overshoot:0.1, Pivot:{x:12,y:12} }, 'Wheel 1': {Motion:'orbit',Pivot:{x:6.75,y:6.75}} };
assert.ok(sameMotion(dialValuesToSpec(panelSnapshot,truck,panelSnapshot),truck),'Panel normalization is not an edit');
const edited = structuredClone(panelSnapshot); edited['Forward roll'].Distance=1.25;
const patched = dialValuesToSpec(edited,truck,panelSnapshot);
assert.equal(patched.parts[0].params.distance,1.25);
assert.equal(patched.parts[0].params.overshoot,truck.parts[0].params.overshoot,'Unedited overshoot retains precision');
assert.deepEqual(patched.parts[1].origin,truck.parts[1].origin,'Unedited wheel pivot retains precision');
const config = specToDialConfig(truck,{ownerMode:true}) as any;
assert.equal(config['Forward roll'].Distance[0],truck.parts[0].params.distance,'Distance control displays the authored value');
console.log(`PASS: ${icons.length} icons / ${variants} variants / ${partCount} parts. ${curated} authored, ${originals} protected originals, ${signatures.size} distinct part configurations.`);
console.log('Verified: complete storyboards, valid path ownership and pivots, recipe parameters, reduced motion, 10% playback, semantic regressions, and every standalone TSX export.');
console.log(categories);
