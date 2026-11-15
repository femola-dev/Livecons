// Auto-assignment: picks motion per icon from its name and shape, not its category.
// Rules run in order; the first that applies wins. Unmatched icons get a safe
// category fallback. Every result is status "auto" until reviewed on the contact sheet.

import { contains, measurePath, unionBounds, type Bounds, type PathGeometry } from "./geometry";
import { RECIPES, defaultParams } from "./recipes";
import type {
  IconStyle,
  MotionPart,
  MotionSpec,
  MotionTransition,
  MotionTrigger,
  ParamValue,
  Point,
  RecipeId,
} from "./types";

export interface AssignInput {
  id: string;
  name: string;
  category: string;
  variant: IconStyle;
  paths: { id: string; d: string; fill?: string; stroke?: string }[];
}

type Anchor = "center" | "top" | "bottom" | "left" | "right" | "bottom-left" | "top-left" | Point;

interface AddOptions {
  origin?: Anchor;
  delay?: number;
  transition?: MotionTransition;
  label?: string;
}

const snap = (n: number) => Math.round(n * 4) / 4;

/** Words that mark a "host" shape carrying a small symbol, e.g. "House + Heart". */
const HOST = /\b(house|home|bag|basket|cloud|server|wi-?fi|phone|folder|file|user|cart|shield|smart|mobile|sync|calendar)\b|\+|with/;

class Ctx {
  readonly geo: PathGeometry[];
  readonly name: string;
  readonly lined: boolean;
  readonly container: string | null;
  readonly content: string[];
  readonly largest: PathGeometry;
  readonly accents: string[];
  parts: MotionPart[] = [];
  trigger: MotionTrigger = "hover";
  private n = 0;

  constructor(readonly input: AssignInput) {
    this.geo = input.paths.map((p) => measurePath(p.id, p.d));
    this.name = input.name.toLowerCase();
    this.lined = input.variant === "Lined";
    this.largest = [...this.geo].sort((a, b) => b.bounds.area - a.bounds.area)[0];

    // A container is a big shape (circle / square frame) that encloses every other path.
    const big = this.largest;
    const others = this.geo.filter((g) => g !== big);
    this.container =
      others.length > 0 &&
      big.bounds.w >= 15 &&
      big.bounds.h >= 15 &&
      others.every((g) => contains(big.bounds, g.bounds))
        ? big.id
        : null;
    this.content = this.geo.filter((g) => g.id !== this.container).map((g) => g.id);

    const pool = this.geo.filter((g) => g.id !== this.container);
    const top = Math.max(...pool.map((g) => g.bounds.area));
    this.accents =
      pool.length > 1 ? pool.filter((g) => g.bounds.area < top * 0.4).map((g) => g.id) : [];
  }

  get single() {
    return this.geo.length === 1;
  }
  get composite() {
    return HOST.test(this.name) && this.accents.length > 0;
  }
  g(id: string) {
    return this.geo.find((x) => x.id === id)!;
  }
  bounds(ids: string[] | "*"): Bounds {
    const list = ids === "*" ? this.geo : ids.map((id) => this.g(id));
    return unionBounds(list.map((x) => x.bounds));
  }
  /** Moving pieces for a symbol rule: the symbol in a composite, the content in a frame, or the whole icon. */
  target(): string[] | "*" {
    if (this.composite) return this.accents;
    if (this.container && this.content.length) return this.content;
    return "*";
  }
  sortBy(ids: string[], key: (g: PathGeometry) => number) {
    return [...ids].sort((a, b) => key(this.g(a)) - key(this.g(b)));
  }
  origin(ids: string[] | "*", anchor: Anchor = "center"): Point {
    if (typeof anchor === "object") return { x: snap(anchor.x), y: snap(anchor.y) };
    const b = this.bounds(ids);
    const at: Record<Exclude<Anchor, Point>, [number, number]> = {
      center: [b.cx, b.cy],
      top: [b.cx, b.minY],
      bottom: [b.cx, b.maxY],
      left: [b.minX, b.cy],
      right: [b.maxX, b.cy],
      "bottom-left": [b.minX, b.maxY],
      "top-left": [b.minX, b.minY],
    };
    const [x, y] = at[anchor];
    return { x: snap(x), y: snap(y) };
  }

  add(ids: string[] | "*", recipe: RecipeId, params: Record<string, ParamValue> = {}, opts: AddOptions = {}) {
    if (ids !== "*" && ids.length === 0) return this;
    // Drawing needs strokes; filled shapes get a pop instead.
    const targetPaths = ids === "*" ? this.input.paths : this.input.paths.filter((p) => ids.includes(p.id));
    if (recipe === "draw" && (!this.lined || targetPaths.some((p) => p.stroke === "none" || (p.fill && p.fill !== "none")))) {
      recipe = "pop";
      params = {};
    }
    // A part covering every path is the root.
    const all = ids === "*" || ids.length === this.geo.length;
    const pathIds = all && recipe !== "draw" ? "*" : ids === "*" ? this.geo.map((g) => g.id) : ids;
    this.n++;
    this.parts.push({
      id: `part-${this.n}`,
      label: opts.label ?? (pathIds === "*" ? "Icon" : `Part ${this.n}`),
      pathIds,
      origin: this.origin(ids, opts.origin),
      recipe,
      params: { ...defaultParams(recipe), ...params },
      transition: opts.transition ?? RECIPES[recipe].defaultTransition,
      delay: opts.delay ?? 0,
    });
    return this;
  }

  /** One part per path, each starting a little after the last. */
  stagger(ids: string[], recipe: RecipeId, params: Record<string, ParamValue> = {}, step = 0.08, opts: Omit<AddOptions, "delay"> & { originEach?: Anchor } = {}) {
    // Long rows (e.g. a 9-bar equalizer) compress so the whole wave finishes within ~0.4s of stagger.
    const s = Math.min(step, 0.4 / Math.max(1, ids.length - 1));
    ids.forEach((id, i) =>
      this.add([id], recipe, params, { ...opts, origin: opts.originEach ?? opts.origin, delay: round2(i * s) })
    );
    return this;
  }
}

const round2 = (n: number) => Math.round(n * 100) / 100;

function direction(name: string): string | null {
  if (/(&|expand|swap|exchange|transfer)/.test(name)) return null;
  if (/\(\+40°\)|outgoing|outcoing|paper plane|location arrow|navigation|rocket|share/.test(name)) return "up-right";
  if (/\(-135°\)|incoming/.test(name)) return "down-left";
  if (/download|\bdown\b|deposit/.test(name)) return "down";
  if (/upload|\bup\b|withdraw/.test(name)) return "up";
  if (/left|backward|reply/.test(name)) return "left";
  if (/right|forward|login|logout|next|send/.test(name)) return "right";
  return null;
}

type Rule = { id: string; test: RegExp; apply: (c: Ctx) => void | false };

const RULES: Rule[] = [
  {
    id: "loading",
    test: /loading|spinner/,
    apply: (c) => {
      c.trigger = "loop";
      c.add("*", "orbit", { degrees: 360 }, { transition: { type: "easing", duration: 1, ease: [0, 0, 1, 1] } });
    },
  },
  {
    id: "bell",
    test: /\bbell\b/,
    apply: (c) => {
      const top = c.bounds("*").minY;
      if (c.single || /off/.test(c.name)) {
        c.add("*", "ring", {}, { origin: { x: 12, y: top } });
        return;
      }
      const big = c.largest;
      const clapper = c.geo
        .filter((g) => g !== big && g.bounds.cy > big.bounds.cy && g.bounds.area < big.bounds.area * 0.3)
        .sort((a, b) => b.bounds.cy - a.bounds.cy)[0];
      const bell = c.geo.filter((g) => g !== clapper).map((g) => g.id);
      c.add(bell, "ring", {}, { origin: { x: 12, y: top }, label: "Bell" });
      if (clapper)
        c.add([clapper.id], "ring", { amount: 20 }, { origin: { x: 12, y: top }, delay: 0.05, label: "Clapper" });
    },
  },
  {
    id: "gear",
    test: /gear|cog|settings(?! slider)/,
    apply: (c) => {
      c.add([c.largest.id], "spin", { degrees: 120 }, { label: "Gear" });
      c.stagger(c.geo.filter((g) => g !== c.largest).map((g) => g.id), "pop", { amount: 0.15 }, 0.05);
    },
  },
  {
    id: "sliders",
    test: /slider|filter/,
    apply: (c) => {
      if (c.single) return false;
      const knobs = c.accents.length ? c.accents : c.content;
      knobs.forEach((id, i) =>
        c.add([id], "nudge", { direction: i % 2 ? "left" : "right", distance: 2, overshoot: 0.2 }, { delay: round2(i * 0.06) })
      );
    },
  },
  {
    id: "sync",
    test: /sync|synchron|repeat|loop|refresh|reload/,
    apply: (c) => {
      if (c.composite) {
        c.add(c.accents, "pop", { amount: 0.2 }, { delay: 0.1 });
        c.add(c.geo.filter((g) => !c.accents.includes(g.id)).map((g) => g.id), "orbit", { degrees: 180 });
        return;
      }
      c.add("*", "orbit", { degrees: /repeat|loop/.test(c.name) ? 360 : 180 }, { origin: { x: 12, y: 12 } });
    },
  },
  {
    id: "check",
    test: /check|\btick\b/,
    apply: (c) => {
      const t = c.composite ? c.accents : c.container ? c.content : c.geo.map((g) => g.id);
      if (!c.lined) {
        c.add(t, "pop", { amount: 0.16, squash: 0.12 });
        return;
      }
      // Draw the tick from its left end towards the right.
      const strokes = c.sortBy(t as string[], (g) => g.bounds.minX);
      strokes.forEach((id, i) => {
        const g = c.g(id);
        const fromLeft = g.start[0] <= g.end[0];
        c.add([id], "draw", { reverse: !fromLeft }, {
          delay: round2(i * 0.16),
          transition: { type: "easing", duration: i === 0 ? 0.18 : 0.26, ease: [0.22, 1, 0.36, 1] },
        });
      });
      if (c.container) c.add([c.container], "pop", { amount: 0.06, squash: 0.04 }, { delay: 0.3 });
    },
  },
  {
    id: "close",
    test: /x-mark|close sign|cancel|\bx\b/,
    apply: (c) => {
      const t = c.target();
      c.add(t, "spin", { degrees: 90 }, { origin: t === "*" ? { x: 12, y: 12 } : "center", transition: { type: "spring", visualDuration: 0.45, bounce: 0.3 } });
    },
  },
  {
    id: "heartbeat",
    test: /heartbeat|pulse/,
    apply: (c) => {
      c.add("*", "beat", { amount: 0.1 });
    },
  },
  {
    id: "heart",
    test: /heart/,
    apply: (c) => {
      const t = c.composite ? c.accents : "*";
      c.add(t, "beat", { amount: 0.14 }, { origin: t === "*" ? { x: 12, y: 14 } : "center" });
    },
  },
  {
    id: "search",
    test: /search|magnif/,
    apply: (c) => {
      const t = c.composite ? c.accents : "*";
      c.add(t, "wiggle", { amount: 12 }, { origin: "center" });
    },
  },
  {
    id: "zoom",
    test: /zoom/,
    apply: (c) => {
      c.add("*", "pop", { amount: 0.12, squash: 0.06 });
    },
  },
  {
    id: "lock",
    test: /\block\b|locker|vault|password/,
    apply: (c) => {
      if (c.composite) {
        c.add(c.accents, "shake", { distance: 1 });
        return;
      }
      if (c.single) {
        c.add("*", "shake", { distance: 1.25 });
        return;
      }
      // The shackle is the topmost piece; it lifts.
      const shackle = [...c.geo].sort((a, b) => a.bounds.cy - b.bounds.cy)[0];
      c.add([shackle.id], "nudge", { direction: "up", distance: 1.75, overshoot: 0.3 }, { label: "Shackle" });
    },
  },
  {
    id: "key",
    test: /\bkeys?\b|keyhole/,
    apply: (c) => {
      const t = c.composite ? c.accents : "*";
      c.add(t, "tilt", { amount: -25 }, { origin: "center" });
    },
  },
  {
    id: "bin",
    test: /\bbin\b|trash|delete/,
    apply: (c) => {
      if (c.single) {
        c.add("*", "wiggle", { amount: 8 }, { origin: "bottom" });
        return;
      }
      const top = c.bounds("*").minY;
      const lid = c.geo.filter((g) => g.bounds.cy < top + 4).map((g) => g.id);
      if (!lid.length) return false;
      c.add(lid, "tilt", { amount: -16 }, { origin: "left", label: "Lid" });
    },
  },
  {
    id: "eye",
    test: /\beye\b|face id/,
    apply: (c) => {
      c.add("*", "blink", { squeeze: /off/.test(c.name) ? 0.5 : 0.1 }, { origin: { x: 12, y: 12 } });
    },
  },
  {
    id: "stars",
    test: /stars?|sparkle|magic/,
    apply: (c) => {
      if (c.composite || /moon/.test(c.name)) {
        c.stagger(c.accents, "pop", { amount: 0.3, squash: 0.2 }, 0.09);
        c.add(c.geo.filter((g) => !c.accents.includes(g.id)).map((g) => g.id), "tilt", { amount: -10 });
        return;
      }
      if (/magic|wand/.test(c.name)) {
        c.add("*", "wiggle", { amount: 10 }, { origin: "bottom-left" });
        return;
      }
      if (c.single) {
        c.add("*", "spin", { degrees: 72 }, { transition: { type: "spring", visualDuration: 0.5, bounce: 0.3 } });
        return;
      }
      c.stagger(c.sortBy(c.content, (g) => -g.bounds.area), "pop", { amount: 0.25, squash: 0.15 }, 0.09);
    },
  },
  {
    id: "sun",
    test: /\bsun\b|sunrise|sunset/,
    apply: (c) => {
      if (/rise|set/.test(c.name)) {
        c.add(c.content.filter((id) => id !== c.largest.id), "nudge", { direction: "up", distance: 2 });
        return;
      }
      if (c.single) {
        c.add("*", "spin", { degrees: 45 }, { origin: { x: 12, y: 12 } });
        return;
      }
      const rays = c.geo.filter((g) => g !== c.largest).map((g) => g.id);
      c.add(rays, "spin", { degrees: 45 }, { origin: c.origin([c.largest.id]), label: "Rays" });
      c.add([c.largest.id], "pop", { amount: 0.08, squash: 0.04 }, { label: "Core" });
    },
  },
  {
    id: "moon",
    test: /moon/,
    apply: (c) => {
      c.add("*", "tilt", { amount: -14 }, { origin: "center" });
    },
  },
  {
    id: "rain",
    test: /\brain\b|\bsnow\b|storm/,
    apply: (c) => {
      const drops = c.accents.length ? c.accents : c.content.slice(1);
      c.stagger(c.sortBy(drops, (g) => g.bounds.cx), "drop", { distance: 3 }, 0.08);
    },
  },
  {
    id: "flash",
    test: /flash|lightning|bolt/,
    apply: (c) => {
      if (/flashlight/.test(c.name)) {
        c.add("*", "tilt", { amount: -10 }, { origin: "bottom" });
        return;
      }
      c.add("*", "fade", { dim: 0.25, flashes: 2 });
    },
  },
  {
    id: "snowflake",
    test: /snowflake|virus|radioactive|fan/,
    apply: (c) => {
      c.add("*", "spin", { degrees: 60 }, { origin: { x: 12, y: 12 } });
    },
  },
  {
    id: "fire",
    test: /fire|flame|candle/,
    apply: (c) => {
      c.add("*", "stretch", { axis: "y", amount: 0.1 }, { origin: "bottom" });
    },
  },
  {
    id: "cloud",
    test: /cloud|balloon|drone|tornado|windsock|umbrella|wave/,
    apply: (c) => {
      if (c.composite && /cloud/.test(c.name)) {
        c.add(c.accents, "nudge", { direction: direction(c.name) ?? "up", distance: 1.5 });
        return;
      }
      if (/tornado|windsock|umbrella/.test(c.name)) {
        c.add("*", "wiggle", { amount: 8 }, { origin: "bottom" });
        return;
      }
      c.add("*", "float");
    },
  },
  {
    id: "drop",
    test: /\bdrop\b|^water$/,
    apply: (c) => {
      c.add("*", "drop", { distance: 3 });
    },
  },
  {
    id: "wifi",
    test: /wi-?fi|signal|rss|podcast|nfc/,
    apply: (c) => {
      if (/alert|issue|off/.test(c.name) && c.accents.length) {
        c.add(c.accents, "shake", { distance: 1 });
        return;
      }
      if (c.single) {
        c.add("*", "fade", { dim: 0.35 });
        return;
      }
      // Waves light up from the source outwards.
      c.stagger(c.sortBy(c.content, (g) => g.bounds.area), "fade", { dim: 0.15 }, 0.1);
    },
  },
  {
    id: "volume",
    test: /volume|sound|speaker|mute|megaphone|trumpet/,
    apply: (c) => {
      if (/mute/.test(c.name) && c.accents.length) {
        c.add(c.accents, "shake", { distance: 1 });
        return;
      }
      const waves = c.geo.filter((g) => g !== c.largest).map((g) => g.id);
      if (!waves.length || /megaphone|trumpet/.test(c.name)) {
        c.add("*", "tilt", { amount: -10 }, { origin: "left" });
        return;
      }
      c.stagger(c.sortBy(waves, (g) => g.bounds.cx), "fade", { dim: 0.15 }, 0.1);
    },
  },
  {
    id: "line-chart",
    test: /line chart|trend|graph/,
    apply: (c) => {
      const lines = c.container ? c.content : c.geo.filter((g) => !g.closed).map((g) => g.id);
      if (!lines.length) return false;
      c.stagger(c.sortBy(lines, (g) => g.bounds.minX), "draw", {}, 0.12);
    },
  },
  {
    id: "bars",
    test: /bar chart|candlestick|equalizer|chart|stats/,
    apply: (c) => {
      if (/pie/.test(c.name)) {
        c.add(c.accents.length ? c.accents : "*", "pop", { amount: 0.15 });
        return;
      }
      const bars = c.composite || c.container ? c.content : c.geo.map((g) => g.id);
      if (bars.length < 2) {
        c.add("*", "stretch", { axis: "y", amount: -0.3 }, { origin: "bottom" });
        return;
      }
      c.stagger(c.sortBy(bars, (g) => g.bounds.cx), "stretch", { axis: "y", amount: -0.45 }, 0.07, { originEach: "bottom" });
    },
  },
  {
    id: "dots",
    test: /3 dots|dots|ellipsis/,
    apply: (c) => {
      const vertical = /vertical/.test(c.name);
      const dots = c.sortBy(c.content, (g) => (vertical ? g.bounds.cy : g.bounds.cx));
      if (dots.length < 2) {
        c.add("*", "pop");
        return;
      }
      c.stagger(dots, vertical ? "pop" : "lift", vertical ? { amount: 0.3 } : { distance: 2, grow: 0 }, 0.08);
    },
  },
  {
    id: "lines",
    test: /\b(list|text|align|burger|menu|bullet|queue|playlist|number list)\b/,
    apply: (c) => {
      const lines = c.sortBy(c.content, (g) => g.bounds.cy * 100 + g.bounds.cx);
      if (lines.length < 2) {
        c.add("*", "nudge", { direction: "right", distance: 1.5 });
        return;
      }
      if (c.lined) c.stagger(lines, "draw", {}, 0.06, { transition: { type: "easing", duration: 0.3, ease: [0.22, 1, 0.36, 1] } });
      else c.stagger(lines, "nudge", { direction: "right", distance: 1.5, overshoot: 0.2 }, 0.05);
    },
  },
  {
    id: "clock",
    test: /clock|time|stopwatch|watch|timer/,
    apply: (c) => {
      if (/watch/.test(c.name) && !/stopwatch/.test(c.name)) {
        c.add("*", "lift");
        return;
      }
      const hands = c.container ? c.content : c.accents;
      if (!hands.length || c.single) {
        c.add("*", "wiggle", { amount: 8 });
        return;
      }
      const face = c.container ?? c.largest.id;
      c.add(hands, "orbit", { degrees: 360 }, { origin: c.origin([face]), label: "Hands" });
    },
  },
  {
    id: "hourglass",
    test: /hourglass/,
    apply: (c) => {
      c.add("*", "spin", { degrees: 180 }, { transition: { type: "spring", visualDuration: 0.6, bounce: 0.2 } });
    },
  },
  {
    id: "compass",
    test: /compass|gps|crosshair|target|goal/,
    apply: (c) => {
      const t = c.target();
      c.add(t, "ring", { amount: 24, swings: 3 }, { origin: { x: 12, y: 12 } });
    },
  },
  {
    id: "globe",
    test: /globe|earth|atom|react|planet|blockchain/,
    apply: (c) => {
      c.add("*", /atom|react/.test(c.name) ? "orbit" : "wiggle", /atom|react/.test(c.name) ? { degrees: 180 } : { amount: 10 }, { origin: { x: 12, y: 12 } });
    },
  },
  {
    id: "location",
    test: /location|\bpin\b|marker|map|direction/,
    apply: (c) => {
      if (/arrow|navigation/.test(c.name)) {
        c.add("*", "nudge", { direction: "up-right", distance: 2.5 });
        return;
      }
      if (c.composite && !/location/.test(c.name.split("+")[0])) {
        c.add(c.accents, "lift", { distance: 2 });
        return;
      }
      if (/map|direction/.test(c.name)) {
        c.add("*", "tilt", { amount: -8 }, { origin: "bottom" });
        return;
      }
      c.add("*", "lift", { distance: 3, grow: 0 }, { origin: "bottom", transition: { type: "easing", duration: 0.55, ease: [0.34, 1.3, 0.64, 1] } });
    },
  },
  {
    id: "arrow",
    test: /arrow|chevron|download|upload|login|logout|forward|backward|reply|paper plane|send|share|deposit|withdraw|incoming|outgoing|outcoing|next|cursor|navigation/,
    apply: (c) => {
      const dir = direction(c.name);
      if (/cursor/.test(c.name)) {
        c.add("*", /click/.test(c.name) ? "pop" : "nudge", /click/.test(c.name) ? { amount: 0, squash: 0.12 } : { direction: "up-left", distance: 1.5 }, { origin: "top-left" });
        return;
      }
      if (!dir) {
        c.add("*", "pop", { amount: 0.1, squash: 0.05 });
        return;
      }
      let moving: string[] | "*" = c.target();
      // Trays / doors / servers stay put; only the arrow moves.
      if (moving === "*" && !c.single && /download|upload|login|logout|server|deposit|withdraw|share|reply/.test(c.name)) {
        const anchor = c.largest.id;
        moving = c.geo.filter((g) => g.id !== anchor).map((g) => g.id);
      }
      c.add(moving, "nudge", { direction: dir, distance: /chevron/.test(c.name) ? 2 : 3, overshoot: 0.3 }, { label: "Arrow" });
    },
  },
  {
    id: "play",
    test: /\bplay\b|pause|stop|record/,
    apply: (c) => {
      const t = c.target();
      if (/pause/.test(c.name) && t !== "*" && t.length >= 2) {
        c.stagger(t, "stretch", { axis: "y", amount: -0.3 }, 0.08);
        return;
      }
      c.add(t, "pop", { amount: 0.14, squash: 0.1 });
    },
  },
  {
    id: "phone",
    test: /\bphone\b|\bcall\b/,
    apply: (c) => {
      if (/mobile|iphone/.test(c.name)) {
        c.add("*", "wiggle", { amount: 6 });
        return;
      }
      c.add("*", "ring", { amount: 10, swings: 5 }, { origin: { x: 12, y: 12 } });
    },
  },
  {
    id: "mail",
    test: /envelope|mail|inbox|archive/,
    apply: (c) => {
      c.add("*", "lift", { distance: 2, grow: 0.03 });
    },
  },
  {
    id: "chat",
    test: /chat|speech|bubble|comment|message|messanger/,
    apply: (c) => {
      if (c.geo.length > 1 && /2|bubbles/.test(c.name)) {
        c.stagger(c.sortBy(c.content, (g) => g.bounds.minX), "pop", { amount: 0.12 }, 0.1, { originEach: "bottom-left" });
        return;
      }
      c.add("*", "pop", { amount: 0.12, squash: 0.08 }, { origin: "bottom-left" });
    },
  },
  {
    id: "hand",
    test: /\bhand\b|wave|palm/,
    apply: (c) => {
      c.add("*", "ring", { amount: 14, swings: 4 }, { origin: "bottom" });
    },
  },
  {
    id: "thumbs",
    test: /thumbs/,
    apply: (c) => {
      c.add("*", "tilt", { amount: /down/.test(c.name) ? 14 : -14 }, { origin: "bottom-left" });
    },
  },
  {
    id: "user",
    test: /\busers?\b|smiley|accessibility/,
    apply: (c) => {
      if (/smiley/.test(c.name)) {
        c.add("*", "wiggle", { amount: 8 });
        return;
      }
      if (/users/.test(c.name) && c.geo.length > 1) {
        c.stagger(c.sortBy(c.content, (g) => g.bounds.cx), "lift", { distance: 1.5, grow: 0 }, 0.08);
        return;
      }
      const head = [...c.geo].sort((a, b) => a.bounds.cy - b.bounds.cy)[0];
      c.add(c.single ? "*" : [head.id], "lift", { distance: 1.5, grow: 0.05 });
    },
  },
  {
    id: "edit",
    test: /pencil|\bpen\b|quill|\bedit\b|brush|eraser/,
    apply: (c) => {
      if (/eraser/.test(c.name)) {
        c.add("*", "shake", { distance: 1.5 });
        return;
      }
      c.add("*", "wiggle", { amount: 10 }, { origin: "bottom-left" });
    },
  },
  {
    id: "scissors",
    test: /scissors/,
    apply: (c) => {
      c.add("*", "wiggle", { amount: 6 });
    },
  },
  {
    id: "coin",
    test: /coin|dollar|euro|pound|\byen\b|rupee|bitcoin|ethereum|litecoin|dogecoin|xrp|polkadot|%|hash|@|at sign/,
    apply: (c) => {
      c.add("*", "flip", { turns: 1 });
    },
  },
  {
    id: "vehicle",
    test: /\bcar\b|truck|bike|train|bus|delivery/,
    apply: (c) => {
      c.add("*", "nudge", { direction: "right", distance: 2.5, overshoot: 0.35 });
    },
  },
  {
    id: "plane",
    test: /plane|rocket|airplane/,
    apply: (c) => {
      c.add("*", "nudge", { direction: "up-right", distance: 2.5, overshoot: 0.3 });
    },
  },
  {
    id: "boat",
    test: /ship|sailboat|boat/,
    apply: (c) => {
      c.add("*", "ring", { amount: 7, swings: 3 }, { origin: "bottom" });
    },
  },
  {
    id: "flag",
    test: /flag/,
    apply: (c) => {
      c.add("*", "tilt", { amount: -8 }, { origin: "bottom-left" });
    },
  },
  {
    id: "tag",
    test: /\btags?\b|price|coupon|discount|label|bookmark/,
    apply: (c) => {
      c.add("*", "tilt", { amount: -12 }, { origin: "top" });
    },
  },
  {
    id: "cart",
    test: /cart|basket|\bbag\b|backpack|shop|buy|sell|gift|present|parcel|box|package/,
    apply: (c) => {
      if (/cart/.test(c.name)) {
        c.add("*", "nudge", { direction: "right", distance: 2, overshoot: 0.35 });
        return;
      }
      c.add("*", "lift", { distance: 2, grow: 0.03 });
    },
  },
  {
    id: "camera",
    test: /camera|webcam|video|image|photo|gif|media|scanner|projector/,
    apply: (c) => {
      const t = c.accents.length && !/image|photo|media|gif/.test(c.name) ? c.accents : "*";
      c.add(t, "pop", { amount: 0.12, squash: 0.08 });
    },
  },
  {
    id: "music",
    test: /music|\bnote\b|headphone|headset|airpods|microphone|\bmic\b|voice/,
    apply: (c) => {
      if (/microphone|mic|voice/.test(c.name)) {
        c.add("*", "tilt", { amount: -10 }, { origin: "bottom" });
        return;
      }
      c.add("*", "beat", { amount: 0.08 });
    },
  },
  {
    id: "battery",
    test: /battery|power|plug|socket|usb|charge/,
    apply: (c) => {
      if (/usb/.test(c.name)) {
        c.add("*", "nudge", { direction: "right", distance: 1.5 });
        return;
      }
      if (/battery/.test(c.name) && c.accents.length) {
        c.add(c.accents, "fade", { dim: 0.2, flashes: 2 });
        return;
      }
      c.add("*", "pop", { amount: 0.1 });
    },
  },
  {
    id: "layers",
    test: /layers?|stack|database|storage|server|drive|disk|floppy|sd card/,
    apply: (c) => {
      if (c.composite) {
        c.add(c.accents, "pop", { amount: 0.2 });
        return;
      }
      if (/layers?|stack/.test(c.name) && c.geo.length > 1) {
        c.stagger(c.sortBy(c.content, (g) => g.bounds.cy), "lift", { distance: 1.5, grow: 0 }, 0.07);
        return;
      }
      c.add("*", "lift", { distance: 1.5, grow: 0.02 });
    },
  },
  {
    id: "folder",
    test: /folder|file|document|clipboard|book|invoice|receipt|certificate|blackboard/,
    apply: (c) => {
      if (/book open/.test(c.name)) {
        c.add("*", "stretch", { axis: "x", amount: 0.08 });
        return;
      }
      c.add("*", "lift", { distance: 2, grow: 0.02 });
    },
  },
  {
    id: "money",
    test: /cash|money|wallet|bank|piggy|atm|card|deposit|withdraw|gold|diamond|mobile pay|paypal/,
    apply: (c) => {
      if (/piggy/.test(c.name)) {
        c.add("*", "wiggle", { amount: 8 }, { origin: "bottom" });
        return;
      }
      if (/diamond/.test(c.name)) {
        c.add("*", "spin", { degrees: 15 }, { transition: { type: "spring", visualDuration: 0.5, bounce: 0.4 } });
        return;
      }
      c.add("*", "lift", { distance: 2, grow: 0.03 });
    },
  },
  {
    id: "ball",
    test: /ball|baseball|basketball|football|tennis|golf|bowling/,
    apply: (c) => {
      c.add("*", "lift", { distance: 3.5, grow: 0 }, { transition: { type: "easing", duration: 0.5, ease: [0.33, 0, 0.67, 1] } });
    },
  },
  {
    id: "trophy",
    test: /trophy|medal|award|badge|free|new|crown/,
    apply: (c) => {
      c.add("*", "pop", { amount: 0.14, squash: 0.08 }, { origin: "bottom" });
    },
  },
  {
    id: "door",
    test: /\bdoor\b|garage|open sign|sold sign|rent sign|hotel sign/,
    apply: (c) => {
      if (/sign/.test(c.name)) {
        c.add("*", "ring", { amount: 8, swings: 3 }, { origin: "top" });
        return;
      }
      c.add("*", "stretch", { axis: "x", amount: -0.12 }, { origin: "left" });
    },
  },
];

const CATEGORY_FALLBACK: Record<string, (c: Ctx) => void> = {
  Brand: (c) => c.add("*", "pop", { amount: 0.1, squash: 0.06 }),
  Devices: (c) => c.add("*", "lift", { distance: 1.5, grow: 0.03 }),
  Ecommerce: (c) => c.add("*", "lift", { distance: 2, grow: 0.03 }),
  Finance: (c) => c.add("*", "pop", { amount: 0.12, squash: 0.06 }),
  Food: (c) => c.add("*", "wiggle", { amount: 7 }, { origin: "bottom" }),
  Health: (c) => c.add("*", "beat", { amount: 0.1 }),
  Interface: (c) => c.add("*", "pop", { amount: 0.12, squash: 0.08 }),
  Music: (c) => c.add("*", "beat", { amount: 0.08 }),
  "Real Estate": (c) => c.add("*", "lift", { distance: 1.75, grow: 0.03 }, { origin: "bottom" }),
  Sport: (c) => c.add("*", "lift", { distance: 2.5, grow: 0 }),
  Travel: (c) => c.add("*", "nudge", { direction: "right", distance: 2 }),
  Weather: (c) => c.add("*", "float"),
};

export function autoSpec(input: AssignInput): MotionSpec {
  let source = "";
  let c = new Ctx(input);
  // Brand logos keep their shape: a gentle pop only, never a name-based motion.
  const rules = input.category === "Brand" ? [] : RULES;
  for (const rule of rules) {
    if (!rule.test.test(c.name)) continue;
    const result = rule.apply(c);
    if (result !== false && c.parts.length) {
      source = `rule:${rule.id}`;
      break;
    }
    c = new Ctx(input); // discard partial work from a rule that declined
  }
  if (!source) {
    (Object.hasOwn(CATEGORY_FALLBACK, input.category) ? CATEGORY_FALLBACK[input.category] : CATEGORY_FALLBACK.Interface)(c);
    source = `fallback:${input.category}`;
  }
  return {
    version: 1,
    iconId: input.id,
    variant: input.variant,
    trigger: c.trigger,
    loopDelay: 0,
    parts: c.parts,
    status: "auto",
    source,
    updatedAt: new Date().toISOString(),
  };
}
