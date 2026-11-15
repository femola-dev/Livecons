import { measurePath, unionBounds, type Bounds } from '../../lib/motion/geometry';
import { pace, paceDelay } from '../../lib/motion/expressive';
import { defaultParams } from '../../lib/motion/recipes';
import type { IconMetadata } from '../../lib/types';
import type { IconStyle, MotionPart, MotionSpec, ParamValue, Point, RecipeId } from '../../lib/motion/types';
import { CATALOG } from './catalog';

type Group = string[] | '*';
export interface Storyboard { gesture: string; amount?: number; groups: Record<IconStyle, string>; intent: string }
export const storyboards = new Map<string, Storyboard>();
for (const [category, text] of Object.entries(CATALOG)) {
  for (const row of text.trim().split('\n')) {
    const [name, verb, lined, filled, intent] = row.split('|').map(s => s.trim());
    if (!name || !verb || !lined || !filled || !intent) throw new Error(`Incomplete storyboard: ${row}`);
    const [gesture, amount] = verb.split(':');
    const key = `livecons/${category}/${name}`;
    if (storyboards.has(key)) throw new Error(`Duplicate storyboard: ${key}`);
    storyboards.set(key, { gesture, amount: amount === undefined ? undefined : Number(amount), groups: { Lined: lined, Filled: filled }, intent });
  }
}

const r = (n: number) => Math.round(n * 1000) / 1000;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/**
 * Expressive pass (v2), calibrated against frame-by-frame measurements of studied reference
 * packs: gestures run ~0.9–1.3s, travel 20–35% of the icon, overshoot scale to ~1.15–1.3 and
 * tilt 12–30°. Storyboards keep their original, quieter numbers; this lifts them in one place
 * so the whole pack stays consistent. Every recipe also switches to its three-act keyframes.
 * The tempo half of the lift (`pace`) lives in lib/motion/expressive, shared with pack import.
 */
function energize(recipe: RecipeId, p: Record<string, ParamValue>): Record<string, ParamValue> {
  const n = (k: string) => Number(p[k]);
  const out: Record<string, ParamValue> = { ...p };
  switch (recipe) {
    case 'nudge':
      if (p.mode === 'through') { out.distance = r(clamp(Math.max(5, n('distance') * 4), 0, 8)); out.overshoot = 0.2; }
      else { out.distance = r(clamp(n('distance') * 2.2, 0, 8)); out.overshoot = 0.3; }
      break;
    case 'tilt': out.amount = r(clamp(n('amount') * 2.2, -30, 30)); break;
    case 'wiggle': out.amount = r(clamp(n('amount') * 2, 0, 30)); break;
    case 'ring': out.amount = r(clamp(n('amount') * 1.5, 0, 40)); break;
    case 'pop': out.amount = r(clamp(n('amount') * 2.3, 0, 0.4)); out.squash = r(clamp(Math.max(n('squash') * 2.5, 0.1), 0, 0.3)); break;
    case 'beat': out.amount = r(clamp(n('amount') * 1.8, 0, 0.4)); break;
    case 'lift': out.distance = r(clamp(n('distance') * 2.5, 0, 6)); break;
    case 'float': out.distance = r(clamp(n('distance') * 2, 0, 5)); break;
    case 'stretch': out.amount = r(clamp(n('amount') * 1.7, -0.9, 0.9)); break;
    case 'fade': out.dim = r(n('dim') * 0.6); break;
  }
  return out;
}
const EASE = [0.37, 0, 0.24, 1] as [number, number, number, number];
const OUT = [0.22, 1, 0.36, 1] as [number, number, number, number];

/** Materialize the explicit storyboard into editable, standalone per-style parts. */
export function authorSpec(icon: IconMetadata, variant: IconStyle): MotionSpec {
  const story = storyboards.get(icon.id);
  if (!story) throw new Error(`Artwork needs a storyboard: ${icon.id}`);
  const data = icon.variants[variant]!;
  const geometry = data.paths.map(p => measurePath(p.id, p.d));
  const byId = new Map(geometry.map(g => [g.id, g]));
  const allIds = data.paths.map(p => p.id);
  const bounds = (ids: Group): Bounds => unionBounds((ids === '*' ? geometry : ids.map(id => {
    const g = byId.get(id);
    if (!g) throw new Error(`Unknown ${id}: ${icon.id} ${variant}`);
    return g;
  })).map(g => g.bounds));
  const full = bounds('*');
  const parse = (s: string): Group => {
    if (s === '*') return '*';
    return s.split(',').flatMap(token => {
      const [from, to] = token.split('-').map(Number);
      if (!Number.isInteger(from) || (to !== undefined && (!Number.isInteger(to) || to < from))) throw new Error(`Invalid path range: ${token}`);
      return Array.from({ length: (to ?? from) - from + 1 }, (_, n) => `path-${from + n}`);
    });
  };
  // A style column may override the verb for that style only: `*@nod:18`.
  const [expression, override] = story.groups[variant].split('@');
  const [verb, verbAmount] = override ? override.split(':') : [story.gesture, story.amount === undefined ? undefined : String(story.amount)];
  if (expression === '-') throw new Error(`Missing ${variant} plan for ${icon.id}`);
  const groups = expression.split(';').map(parse);
  groups.forEach(bounds); // Fail on a stale path ID, never silently drop artwork.
  const primary = groups[0];
  const parts: MotionPart[] = [];
  type Anchor = 'center' | 'top' | 'bottom' | 'left' | 'right' | 'tip' | Point;
  const pivot = (ids: Group, at: Anchor): Point => {
    if (typeof at === 'object') return at;
    const b = bounds(ids);
    return { x: r(at === 'left' || at === 'tip' ? b.minX : at === 'right' ? b.maxX : b.cx), y: r(at === 'top' ? b.minY : at === 'bottom' || at === 'tip' ? b.maxY : b.cy) };
  };
  const add = (ids: Group, recipe: RecipeId, label: string, params: Record<string, ParamValue> = {}, duration = 0.52, delay = 0, anchor: Anchor = 'center') => {
    const uniqueLabel = parts.some(p => p.label === label) ? `${label} ${parts.length + 1}` : label;
    // A whole-icon dim reads as nothing at icon size; a fused silhouette squashes and pops instead.
    if (recipe === 'fade' && ids === '*') { recipe = 'pop'; params = { amount: 0.07, squash: 0.05 }; }
    const energized = energize(recipe, { ...defaultParams(recipe), ...params });
    parts.push({ id: `${verb}-${parts.length + 1}`, label: uniqueLabel, pathIds: ids, origin: pivot(ids, anchor), recipe, params: energized, transition: { type: 'easing', duration: pace(duration), ease: recipe === 'draw' ? OUT : EASE }, delay: paceDelay(delay) });
  };
  const expand = (): Group[] => groups.length > 1 ? groups : (primary === '*' ? allIds : primary).map(id => [id]);
  const ordered = (axis: 'x' | 'y' | 'area' = 'y', reverse = false) => expand().sort((a,b) => {
    const aa = bounds(a), bb = bounds(b);
    const value = axis === 'x' ? aa.cx - bb.cx : axis === 'area' ? aa.area - bb.area : aa.cy - bb.cy || aa.cx - bb.cx;
    return reverse ? -value : value;
  });
  const each = (list: Group[], fn: (ids: Group, i: number, delay: number) => void, interval = 0.065) => list.forEach((g,i) => fn(g,i,Math.min(interval, 0.32 / Math.max(1,list.length-1))*i));
  const nudge = (ids: Group, direction: string, distance: number, label: string, delay = 0, mode: 'bounce' | 'through' = 'bounce') => add(ids,'nudge',label,{ direction, distance, overshoot: 0.12, mode },0.52,delay);
  const amount = (value: number) => verbAmount === undefined ? value : Number(verbAmount);
  const whole = primary === '*' || (groups.length === 1 && primary.length === allIds.length);
  const joined = variant === 'Filled' && whole;
  const pop = (ids: Group, label: string, grow = 0.07, delay = 0) => add(ids,'pop',label,{amount:grow,squash:0.035},0.46,delay);
  const shine = (ids: Group, label: string, delay = 0, dim = 0.55) => add(ids,'fade',label,{dim,flashes:1},0.46,delay);
  const g = verb;

  if (['up','down','left','right','up-right','up-left','down-right','down-left'].includes(g)) {
    // A moving part (an arrow leaving its tray) or a travelling object exits and re-enters;
    // any other whole object stays on stage and bounces in its direction instead.
    const travels = !whole || /rocket|send|plane|telegram|paper|vehicle|car|bike|truck|bus|train|ship|boat|scooter/i.test(icon.name);
    groups.forEach((ids,i) => nudge(ids,g,amount(1.2),g.includes('-') ? 'Directional cue' : `${g[0].toUpperCase()+g.slice(1)} cue`,i*0.045,travels ? 'through' : 'bounce'));
  } else switch (g) {
    case 'tap': groups.forEach(ids => pop(ids,'Acknowledgement',amount(0.07))); break;
    case 'press': groups.forEach(ids => add(ids,'pop','Key press',{amount:0,squash:0.08},0.36)); break;
    case 'breathe': case 'pulse': case 'drum': case 'heart':
      groups.forEach((ids,i) => add(ids,'beat',g === 'heart' ? 'Heartbeat' : g === 'drum' ? 'Audio pulse' : 'Quiet response',{amount:amount(g === 'heart' ? 0.12 : 0.055),beats:g === 'heart' || g === 'drum' ? 2 : 1},g === 'heart' ? 0.68 : 0.56,i*0.055)); break;
    case 'hop': case 'bounce':
      groups.forEach((ids,i) => add(ids,'lift',g === 'bounce' ? 'Ball bounce' : 'Lift and settle',{distance:amount(0.8),grow:g === 'bounce' ? 0.015 : 0},0.56,i*0.06)); break;
    case 'float': groups.forEach(ids => add(ids,'float','Drift',{distance:amount(0.8)},0.86)); break;
    case 'nod': case 'sway': case 'pour': case 'write': case 'sign': case 'tag': case 'needle':
      groups.forEach(ids => add(ids,'tilt',({nod:'Small turn',sway:'Sway',pour:'Pour',write:'Writing stroke',sign:'Hanging sign',tag:'Tag swing',needle:'Needle sweep'})[g]!,{amount:amount(6)},g === 'sign' ? 0.7 : 0.58,0,g === 'sign' ? 'top' : g === 'tag' ? {x:full.maxX-3,y:full.minY+3} : g === 'write' ? 'tip' : g === 'needle' || g === 'nod' ? 'center' : 'bottom')); break;
    case 'search': groups.forEach(ids => add(ids,'wiggle','Searching sweep',{amount:5},0.62,0,'center')); break;
    case 'swing': case 'ring': groups.forEach((ids,i) => add(ids,'ring',g === 'ring' ? 'Ring' : 'Suspended swing',{amount:amount(8),swings:3},0.64,i*0.04,g === 'ring' ? 'center' : 'top')); break;
    case 'bell': {
      const crown = {x:r(full.cx),y:r(full.minY)};
      add(primary,'ring','Bell shell',{amount:12,swings:4},0.64,0,crown);
      if (groups[1]) add(groups[1],'ring','Clapper',{amount:17,swings:4},0.66,0.045,crown);
      break;
    }
    case 'shine': case 'alert': case 'spark':
      groups.forEach((ids,i) => add(ids,'fade',g === 'alert' ? 'Warning acknowledgement' : g === 'spark' ? 'Light flash' : 'Highlight',{dim:g === 'alert' ? 0.35 : g === 'spark' ? 0.25 : 0.6,flashes:g === 'spark' ? 2 : 1},g === 'spark' ? 0.58 : 0.48,i*0.045)); break;
    case 'assemble': case 'twinkle':
      if (g === 'assemble') each(ordered(),(ids,_i,d) => shine(ids,'Module acknowledgement',d,0.45));
      else groups.length === 1 && primary === '*' && geometry.length === 1 ? pop('*','Glint',amount(0.06)) : each(groups.length === 1 && primary !== '*' ? groups : ordered(),(ids,_i,d) => add(ids,'burst','Glint',{amount:0.3,spin:90},0.5,d),0.1);
      break;
    case 'rows': case 'check': case 'trace': case 'scan': {
      const list = g === 'check' || g === 'trace' ? expand() : ordered(g === 'scan' ? 'area' : 'y');
      if (joined) { shine('*',g === 'scan' ? 'Scan acknowledgement' : 'Content acknowledgement',0,0.65); break; }
      each(list,(ids,i,d) => {
        const isStroke = (ids === '*' ? data.paths : data.paths.filter(p=>ids.includes(p.id))).every(p=>p.stroke && p.stroke !== 'none' && (!p.fill || p.fill === 'none'));
        if (!isStroke) { shine(ids,g === 'scan' ? 'Scan detail' : 'Content detail',d,0.4); return; }
        // Keep the tick's connected segments in stroke order; write each from its left end.
        const path = byId.get((ids as string[])[0])!;
        add(ids,'draw',g === 'check' ? `Check stroke ${i+1}` : g === 'scan' ? `Scan ridge ${i+1}` : `Content stroke ${i+1}`,{reverse:path.start[0]>path.end[0]},g === 'check' ? i === 0 && list.length>1 ? 0.18 : 0.28 : 0.36,d);
      },g === 'check' ? 0.15 : 0.065);
      break;
    }
    case 'typing': case 'dots':
      if (joined && geometry.length === 1) { pop('*','Input acknowledgement',0.04); break; }
      each(ordered(),(ids,_i,d) => g === 'typing' ? add(ids,'pop','Key acknowledgement',{amount:0.045,squash:0.11},0.36,d) : add(ids,'lift','Dot wave',{distance:amount(1),grow:0},0.44,d),0.08); break;
    case 'signal':
      if (joined && geometry.length === 1) shine('*','Signal acknowledgement',0,0.6);
      else each(ordered('area'),(ids,i,d) => shine(ids,`Signal stage ${i+1}`,d,0.25),0.085);
      break;
    case 'charge': case 'low':
      if (joined) shine('*',g === 'low' ? 'Low charge warning' : 'Charge acknowledgement',0,g === 'low' ? 0.4 : 0.65);
      else each(ordered('y',true),(ids,i,d) => add(ids,'fade',`Charge segment ${i+1}`,{dim:0.25,flashes:g === 'low' ? 2 : 1},g === 'low' ? 0.65 : 0.42,d),0.09);
      break;
    case 'bars': case 'bars-down':
      if (joined && geometry.length === 1) { shine('*','Chart acknowledgement',0,0.65); break; }
      each(ordered('x'),(ids,i,d) => add(ids,'stretch',`Column ${i+1}`,{axis:'y',amount:-amount(0.25)},0.52,d,'bottom'),0.075); break;
    case 'candles': {
      // Group complete candle bodies and wicks by their drawn x coordinate.
      const columns: string[][] = [];
      for (const p of geometry) {
        const column = columns.find(col=>Math.abs(bounds(col).cx-p.bounds.cx)<0.25);
        if (column) column.push(p.id); else columns.push([p.id]);
      }
      each(columns.sort((a,b)=>bounds(a).cx-bounds(b).cx),(ids,i,d)=>add(ids,'stretch',`Candle with wicks ${i+1}`,{axis:'y',amount:-amount(0.25)},0.58,d,'bottom'),0.08);
      break;
    }
    case 'layers': each(ordered('y',true),(ids,i,d)=>nudge(ids,'up',0.35+i*0.35,`Layer ${i+1}`,d)); break;
    case 'sun':
      add(primary,'spin','Sun rays',{degrees:45},0.66,0,{x:r(full.cx),y:r(full.cy)});
      if (groups[1]) add(groups[1],'beat','Sun core',{amount:0.07,beats:1},0.56,0.06);
      break;
    case 'rain': each(ordered('x'),(ids,i,d)=>nudge(ids,'down',0.75,`Rain drop ${i+1}`,d),0.08); break;
    case 'wave': each(ordered(),(ids,i,d)=>nudge(ids,i%2 ? 'left' : 'right',amount(0.6),`Wave ${i+1}`,d),0.07); break;
    case 'steam': each(ordered('x'),(ids,i,d)=>add(ids,'float',`Steam wisp ${i+1}`,{distance:0.7},0.78,d),0.09); break;
    case 'flicker': groups.forEach((ids,i)=>add(ids,'stretch','Flame',{axis:'y',amount:amount(0.1)},0.58,i*0.055,'bottom')); break;
    case 'squash': groups.forEach((ids,i)=>add(ids,'stretch','Soft settling',{axis:'y',amount:-amount(0.05)},0.52,i*0.04,'bottom')); break;
    case 'flap': case 'awning': case 'door': case 'book': case 'garage':
      if (joined) { add('*','tilt','Intact silhouette response',{amount:3},0.55,0,'bottom'); break; }
      groups.forEach(ids=>add(ids,'stretch',({flap:'Cover fold',awning:'Awning flex',door:'Door hinge',book:'Page turn',garage:'Garage panel'})[g]!,{axis:g === 'door' || g === 'book' ? 'x' : 'y',amount:g === 'awning' ? -0.08 : -0.16},0.58,0,g === 'door' || g === 'book' ? 'left' : g === 'flap' && icon.name === 'Folder' ? 'bottom' : 'top')); break;
    case 'lid':
      if (joined) add('*','tilt','Bin response',{amount:-4},0.54,0,'bottom');
      else add(primary,'tilt','Lid hinge',{amount:-12},0.58,0,'left');
      break;
    case 'gift':
      if (joined) pop('*','Gift anticipation',0.065);
      else add(primary,'lift','Lid and bow',{distance:0.8,grow:0},0.62);
      break;
    case 'flag':
      if (joined) add('*','tilt','Intact flag sway',{amount:3},0.65,0,'bottom');
      else add(primary,'stretch','Attached fabric',{axis:'x',amount:-0.09},0.65,0,'left');
      break;
    case 'shutter': groups.forEach(ids=>add(ids,'blink','Lens shutter',{squeeze:0.6},0.36)); break;
    case 'screen': shine(primary,'Display wake',0,0.5); break;
    case 'lock': case 'unlock':
      if (joined) pop('*',g === 'lock' ? 'Lock confirmation' : 'Unlock confirmation',0.04);
      else nudge(primary,g === 'lock' ? 'down' : 'up',g === 'lock' ? 0.65 : 1.1,'Shackle');
      break;
    case 'clock':
      if (joined) shine('*','Time acknowledgement',0,0.65);
      else add(primary,'orbit','Clock hands',{degrees:360},0.82,0,{x:r(full.cx),y:icon.name === 'Clock' ? 12.8 : icon.name === 'Stopwatch' ? icon.category === 'Sport' ? 13.5 : 13 : 12});
      break;
    case 'rotate': groups.forEach(ids=>add(ids,'spin','Controlled turn',{degrees:amount(90)},0.68)); break;
    case 'orbit': add(primary,'orbit','Complete orbit',{degrees:360},1.1,0,{x:r(full.cx),y:r(full.cy)}); break;
    case 'loading': add(primary,'orbit','Loading rotation',{degrees:360},1.1,0,{x:r(full.cx),y:r(full.cy)}); parts[0].transition={type:'easing',duration:1.1,ease:[0,0,1,1]}; parts[0].params.expressive=false; break;
    case 'coin': add(primary,'stretch','Shallow coin turn',{axis:'x',amount:-amount(0.18)},0.62); break;
    case 'roll': add(primary,'tilt','Short roll',{amount:amount(15)},0.62); break;
    case 'eye': add(primary,'blink','Eye blink',{squeeze:0.12},0.38); break;
    case 'sliders': case 'vertical-sliders':
      each(groups,(ids,i,d)=>nudge(ids,g === 'sliders' ? i%2 ? 'right' : 'left' : i%2 ? 'up' : 'down',variant === 'Filled' ? 0.6 : 1,`Fader ${i+1}`,d),0.07); break;
    case 'vehicle':
      nudge('*','right',1.1,'Forward roll',0,'through');
      if (!whole) groups.forEach((ids,i)=>add(ids,'orbit',`Wheel ${i+1}`,{degrees:360},0.62));
      break;
    case 'split-x': case 'split-y': case 'expand': case 'split-diagonal':
      if (joined) { pop('*','Joined directional response',0.045); break; }
      groups.forEach((ids,i)=>nudge(ids,g === 'split-x' ? i === 0 ? 'left' : 'right' : g === 'split-y' ? i === 0 ? 'up' : 'down' : i === 0 ? 'up-right' : 'down-left',amount(0.8),'Paired directional cue',i*0.035)); break;
    case 'cross': add(primary,'spin','Joined cross',{degrees:90},0.5); break;
    case 'thermal':
      if (variant === 'Filled') shine(primary,'Temperature acknowledgement',0,0.6);
      else add(primary,'stretch','Mercury stem',{axis:'y',amount:-0.3},0.65,0,'bottom');
      break;
    case 'conversation': each(groups,(ids,i,d)=>add(ids,'lift',`Response ${i+1}`,{distance:0.65,grow:0},0.56,d),0.12); break;
    case 'cutlery': each(groups,(ids,i,d)=>add(ids,'tilt',`Utensil ${i+1}`,{amount:i%2 ? 4 : -4},0.56,d,'bottom'),0.09); break;
    case 'click':
      add(primary,'pop','Pointer press',{amount:0,squash:0.08},0.38);
      if (groups[1]) add(groups[1],'fade','Click rays',{dim:0.15,flashes:1},0.4,0.1);
      break;
    case 'wand':
      add(primary,'tilt','Wand flick',{amount:-7},0.52,0,'tip');
      if (groups[1]) add(groups[1],'burst','Delayed sparks',{amount:0.3,spin:90},0.5,0.13);
      break;
    case 'snip':
      if (joined) add('*','tilt','Intact snipping cue',{amount:4},0.52);
      else groups.forEach((ids,i)=>add(ids,'tilt',`Blade ${i+1}`,{amount:i%2 ? -8 : 8},0.52,0,{x:12,y:7.4}));
      break;
    case 'gear':
      add(primary,'spin','Gear teeth',{degrees:120},0.7,0,{x:12,y:12});
      if (groups[1]) pop(groups[1],'Gear hub',0.08,0.08);
      break;
    case 'happy': case 'sad':
      if (joined) add('*','tilt','Expression',{amount:g === 'happy' ? -4 : 3},0.58);
      else {
        add(primary,'blink','Eyes',{squeeze:0.15},g === 'happy' ? 0.32 : 0.42);
        if (groups[1]) add(groups[1],'nudge','Expression',{direction:g === 'happy' ? 'up' : 'down',distance:0.35,overshoot:0},0.46,0.1);
      } break;
    case 'washer': add(primary,'orbit','Drum',{degrees:360},0.9,0,{x:12,y:variant === 'Lined' ? 14.6 : 14.7}); break;
    case 'off': case 'bell-off': {
      // "Disabled" icons: the object dims (or tries to ring) while the slash strikes through it.
      const strokeOnly = (ids: Group) => (ids === '*' ? data.paths : data.paths.filter(p=>ids.includes(p.id))).every(p=>p.stroke && p.stroke !== 'none' && (!p.fill || p.fill === 'none'));
      if (!groups[1] || !strokeOnly(groups[1])) { shine('*','Muted acknowledgement',0,0.6); break; }
      if (g === 'bell-off') add(primary,'ring','Muted ring',{amount:amount(7),swings:3},0.6,0,{x:r(bounds(primary).cx),y:r(bounds(primary).minY)});
      else shine(primary,'Dimmed object',0,0.5);
      const slash = byId.get((groups[1] as string[])[0])!;
      add(groups[1],'draw','Slash',{reverse:slash.start[0]>slash.end[0]},0.34,0.08);
      break;
    }
    case 'cycle': {
      // A looped track redraws, then its arrowhead hands off in the travel direction.
      const track = byId.get((primary as string[])[0])!;
      add(primary,'draw','Track',{reverse:track.start[0]>track.end[0]},0.46);
      if (groups[1]) nudge(groups[1],'left',amount(0.8),'Arrowhead',0.22);
      break;
    }
    case 'drone':
      add('*','lift','Hover lift',{distance:amount(0.9),grow:0},0.62);
      if (groups[0] !== '*') each(groups,(ids,i,d)=>add(ids,'beat',`Rotor ${i+1}`,{amount:0.1,beats:2},0.5,d),0.05);
      break;
    default: throw new Error(`Unknown authored gesture ${g}: ${icon.id}`);
  }
  if (!parts.length) throw new Error(`Empty choreography: ${icon.id} ${variant}`);
  // Secondary action: the still container (tray, box, frame) answers the main gesture with a
  // squash at its peak, the way the reference packs do. Skipped where stillness is the point.
  const claimed = new Set(parts.flatMap(p => p.pathIds === '*' ? allIds : p.pathIds));
  const rest = allIds.filter(id => !claimed.has(id));
  if (rest.length && !parts.some(p => p.pathIds === '*') && !['signal','loading','clock','sliders','vertical-sliders','candles','bars','bars-down'].includes(g)) {
    const moving = unionBounds(geometry.filter(p => claimed.has(p.id)).map(p => p.bounds));
    const still = bounds(rest);
    if (still.area >= moving.area * 0.5) {
      const peak = Math.min(0.4, Math.max(...parts.map(p => p.delay)) + 0.12);
      add(rest,'stretch','Container reaction',{axis:'y',amount:-0.05},0.5,peak / 1.5,'bottom');
    }
  }
  return {version:1,iconId:icon.id,variant,trigger:g === 'loading' ? 'loop' : 'hover',loopDelay:g === 'loading' ? 0 : 0.9,parts,status:'custom',source:`curated:v1/${g}`,intent:story.intent + (joined && geometry.length === 1 ? ' The Filled artwork is one compound silhouette, so it responds as one piece.' : ''),updatedAt:new Date().toISOString()};
}
