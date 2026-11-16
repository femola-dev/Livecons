# Livecons — Motion System Rework Plan

Goal: replace the current category-preset motion with a motion system on par with
[lucide-animated](https://lucide-animated.com), and give the gallery a live tweak panel
(built on [DialKit](https://github.com/joshpuckett/dialkit)) so any icon can get custom motion.

This plan supersedes Phases 3–4 of `implementation-plan.md`. Ingestion (Phase 1) stays as-is,
with some additions.

---

## 1. Why the current motion falls short

| Today (Livecons) | lucide-animated |
|---|---|
| Motion is picked **per category** (`lib/animation/presets.ts`), so every Finance icon gets the same scale. | Motion is picked **per icon**, based on what the icon means: a bell rings, a gear spins, an arrow nudges in its direction. |
| One transform per path, driven by a single `intensity` number (`-100..100`). | Each part has a `normal` and an `animate` state with **keyframe arrays** (`rotate: [0, -10, 10, -10, 0]`) that start and end at rest. |
| Hover sets the final value and holds it there. | Hover plays a short gesture (0.3–0.6s) and the icon comes back to rest. Leaving mid-animation returns smoothly to `normal`. |
| Transform origin is always the bbox centre. | The origin follows the object: a bell swings from its top, a lid hinges at one edge. |
| Paths are anonymous fragments (`path-0..n`) labelled by size. | Paths are grouped into **parts** that move together (the "A" letter vs the arrow in `a-arrow-up`). |
| The icon only reacts when the pointer is over the 36px glyph itself. | The whole card is the hover target, and it drives the icon through an imperative handle (`startAnimation` / `stopAnimation`). |
| Code export is a framer-motion snippet. | It's distributed through a **shadcn registry**: `npx shadcn add @lucide-animated/a-arrow-up`. |

The lucide-animated component pattern (taken from the real registry items):

```tsx
const ARROW_VARIANTS: Variants = {
  normal:  { opacity: 1, y: 0 },
  animate: { opacity: [0, 1], y: [10, 0], transition: { duration: 0.3, delay: 0.2 } },
};
// forwardRef + useImperativeHandle → { startAnimation, stopAnimation }
// useAnimation() controls shared by every <motion.path> in the icon
// a parent that holds the ref takes over hover handling ("controlled mode")
```

---

## 2. Target architecture

```
SVG (ingested) ──► parts (grouped paths, origins)
                        │
       recipe library ──┼──► MotionSpec (JSON, per icon × variant)  ◄── DialKit tweak panel
                        │            │
                        │            ├──► <LiveIcon> runtime (gallery, detail, contact sheet)
                        │            └──► codegen ──► standalone TSX ──► shadcn registry (public/r/*.json)
```

The core idea is that **one data format (`MotionSpec`) drives everything**. The gallery
renders specs at runtime, the tweak panel edits specs, and the exporter compiles specs into
standalone lucide-animated-style components. Nothing is written by hand per icon unless you
choose to tune it.

### 2.1 `MotionSpec` (replaces `VariantAnimation`)

```ts
type AnimProp = "x" | "y" | "rotate" | "scale" | "scaleX" | "scaleY"
              | "opacity" | "pathLength" | "pathOffset" | "skewX";

type Transition =
  | { type: "tween";  duration: number; ease: Ease; delay?: number; times?: number[] }
  | { type: "spring"; visualDuration: number; bounce: number; delay?: number };
// Same two shapes DialKit's spring/easing control returns, so the panel binds directly.

interface PartMotion {
  recipe?: RecipeId;                    // provenance: what generated it (for re-tuning)
  params?: Record<string, number|string>;
  animate: Partial<Record<AnimProp, number[]>>;  // keyframes; normal = rest values
  transition: Transition;
  repeat?: number; repeatDelay?: number;
}

interface Part {
  id: string;                    // "clapper", "arrow", "lid"
  pathIds: string[];             // grouped paths
  origin: Origin;                // "center" | "top" | "bottom-left" | … | { x, y } in viewBox units
  motion?: PartMotion;
}

interface MotionSpec {
  version: 1;
  trigger: "hover" | "click" | "loop" | "mount";
  root?: PartMotion;             // whole-svg motion (bell ring, heart beat)
  parts: Part[];
  status: "auto" | "reviewed" | "custom";   // curation state
  updatedAt: string;
}
```

Storage: one file per icon variant, `db/motion/{variant}/{category}/{slug}.json`. That keeps git
diffs readable and stops the 30k-line `animations-registry.json` from conflicting on every edit.
A build step merges them into one bundle for the gallery.

### 2.2 Recipe library (`lib/motion/recipes/`)

Recipes are named motion verbs with a few parameters. Each one returns a `PartMotion`, and
they're what make the motion read as intentional:

| Recipe | Keyframes (default) | Params | Typical icons |
|---|---|---|---|
| `ring` | rotate `[0,-12,10,-6,3,0]`, origin top | amount, swings | bell, alarm |
| `spin` | rotate `0→180` spring | degrees, bounce | settings, refresh, loader |
| `nudge` | x/y `[0, d, 0]` along a direction | direction, distance | arrows, chevrons, send |
| `draw` | pathLength `[0,1]`, opacity `[0,1]` | stagger | check, signature, chart lines |
| `pop` | scale `[1,1.12,1]` | amount | heart, star, badge |
| `beat` | scale `[1,1.08,1]` ×2 | amount, repeat | heart, health |
| `drop-in` | y `[-6,0]`, opacity `[0,1]` | distance | download, notification dot |
| `lift` | y `[0,-3,0]` + rotate on hinge | hinge side | bin lid, lock shackle, box |
| `wiggle` | rotate `[0,-8,8,-4,0]` | amount | search, edit/pencil |
| `blink` | scaleY `[1,0.1,1]` | — | eye |
| `bars` | scaleY sequence, staggered per part | stagger | chart, equalizer, signal |
| `orbit` | rotate 360, origin centre | duration | globe, planet, sync |
| `float` | y `[0,-2,0]` loop | amount | weather clouds |

Recipes also handle variants. `draw` uses `pathLength` on Lined strokes, but Filled icons are
fills, so on Filled it falls back to a clip-path wipe or an `opacity+scale` reveal. That's
important because 265 of the 515 Filled icons are a single path.

### 2.3 `<LiveIcon>` runtime (replaces `components/AnimatedIcon.tsx`)

- Migrate `framer-motion@11` to `motion` (`motion/react`). It's the same API, it's what
  lucide-animated and DialKit expect, and codegen already targets it.
- A single `useAnimation()` controls every part. The `normal` / `animate` variants are built
  from the spec.
- `forwardRef` exposes `{ startAnimation, stopAnimation }`. Once a parent holds the ref it
  owns hover handling, matching lucide-animated's controlled mode.
- Transform origins use `transformBox: "fill-box"` with origin keywords, or absolute
  viewBox coordinates.
- ~~`vector-effect: non-scaling-stroke`~~ dropped: it ties stroke width to screen pixels, so large previews look hairline. Scale amounts stay ≤ ~25% instead.
- `prefers-reduced-motion` drops to opacity-only motion. A global "reduce motion" toggle
  replaces "Stop All".
- Loop triggers pause when off-screen (IntersectionObserver), which matters on a 500-icon grid.

---

## 3. Phases

### Phase A — Motion foundations
- [x] Re-run `npm run ingest` to pick up the 23 new Lined Real Estate SVGs.
- [x] Swap `framer-motion` for `motion`; update imports.
- [x] Add `MotionSpec` types in `lib/motion/types.ts`.
- [x] Build `<LiveIcon>` with the imperative handle, origins, and reduced motion.
- [x] ~~Migration script~~ — not needed: the old registry held no hand edits, so
      `npm run motion:generate` writes fresh auto specs for all 1029 icon variants instead.
- [ ] Remove `lib/animation/presets.ts` once recipes cover it.

### Phase B — Parts and recipes
- [x] Accurate path geometry (`lib/motion/geometry.ts`); the old analyzer's bboxes were unreliable.
      Parts are grouped per rule (container vs content, small "accent" symbols, topmost lid/shackle).
- [ ] Extend the labeler to **group paths into parts**: overlapping or touching bboxes, shared
      stroke runs, and Figma layer names when they exist. Store `parts[]` next to `paths[]`.
- [ ] Add origin inference per part (bell → top, lid → hinge edge), with manual override.
- [x] Implement the recipe library above, each with Lined and Filled behaviour.
- [x] Add unit checks: every recipe's keyframes start and end at rest, and duration falls
      within 0.25–0.8s (loops excluded).

### Phase C — Auto-assignment across the library
- [x] Write a keyword → recipe rules table (`lib/motion/assign.ts`), matching on icon name
      and tags rather than category. For example `bell|alarm → ring`, `arrow * → nudge(direction from name)`,
      `check|tick → draw`, `heart → beat`, `gear|settings|refresh|sync → spin`,
      `bin|trash|box|lock → lift`, `search|pencil|edit → wiggle`, `eye → blink`,
      `chart|signal|wifi|volume → bars/draw`, weather → `float`.
- [x] Fallback for anything unmatched: a subtle `pop` on the root (scale 1.06, spring bounce 0.3).
      It's safe for every icon.
- [x] Build a **contact sheet** page (`/review`): every icon auto-plays in sequence, can be
      filtered by `status` and recipe, and "mark reviewed" is one keystroke. This is how 541
      icons × 2 variants get curated without opening each one.
- [ ] Three tiers:
  - **Custom**: about 80–120 flagship icons tuned by hand in the panel.
  - **Reviewed**: auto-assigned, then approved on the contact sheet.
  - **Auto**: not yet reviewed.

### Phase D — Gallery rework (lucide-animated parity)
- [ ] Larger tiles where the **whole tile** is the hover target and calls `ref.startAnimation()`
      on enter and `stopAnimation()` on leave. Touch: tap plays once.
- [ ] Search bar with ⌘F / ⌘K, plus category chips and a Lined/Filled toggle.
- [ ] Tile actions: **Copy TSX**, **Copy install command**, **Copy SVG**, **Open in Studio**.
- [ ] Install-command bar with a package manager switcher (pnpm / npm / yarn / bun), as on lucide-animated.
- [ ] Use `content-visibility: auto` on tiles instead of react-window, since 541 tiles is fine for that.
- [ ] Clicking a tile opens a **detail dialog** (route-addressable via `?icon=`) where the tweak panel lives.

### Phase E — Tweak panel (DialKit)
- [ ] Install `dialkit` at a pinned exact version (2.1.0 now; 2.2.0 is only two days old) and
      import `dialkit/styles.css`.
- [ ] Mount `<DialRoot mode="inline" />` inside the detail dialog's side column, so the panel
      docks next to a large preview instead of floating.
- [ ] Generate the panel config from the current spec (`specToDialConfig`):
  - **Trigger**: select (hover / click / loop / mount)
  - **Root**: recipe select, amount slider, transition (DialKit spring/easing editor)
  - **One folder per part**: recipe select, keyframe sliders (amount, distance, degrees),
    transition editor, delay slider, and an **origin** XY pad
  - **Actions**: `replay`, `reset to auto`, `save`, `copy code`
- [ ] Map DialKit values back to the spec (`dialValuesToSpec`) and pass the result to `<LiveIcon>`,
      so the preview updates live. Auto-replay on change, debounced.
- [ ] Key the panel by `iconId:variant:recipeSet`. DialKit configs are fixed in shape per
      mount, so changing a recipe remounts the panel with that recipe's parameters.
- [ ] Highlight a part in the preview when its folder is hovered in the panel.
- [ ] **The panel is public.** Every visitor can tweak any icon and gets their own copy of the
      result. There are two modes:
  - **Visitor mode** (default, production): **Copy TSX**, **Copy install command** for the
    customised version, and **Copy share link**. The link carries the custom spec, compressed,
    in the URL hash, so no account or server storage is needed. Tweaks are remembered in the
    visitor's own browser through DialKit's `persist: true`.
  - **Owner mode** (only in `npm run dev`, or behind an owner-only env flag): adds **Save**,
    which writes `db/motion/...json` through the API route and sets `status: "custom"`. That
    changes the icon's default for everyone. The repo JSON is the source of truth.
- [ ] Custom install command: the registry route `/r/custom/{slug}.json?spec=…` compiles a
      visitor's spec on request, so `npx shadcn add <that url>` installs their version.
- [ ] Set `productionEnabled: true` on the root, because DialKit hides itself in production builds by default.
- [ ] Stretch: use **DialKit Timeline** (`useDialTimeline`) for multi-part icons, where each
      part becomes a clip you can scrub and drag to set delay and stagger visually. This needs
      a scrub render path (`clip.current`) next to the controls-driven one.

### Phase F — Code export and shadcn registry
- [ ] Rewrite `lib/codegen` to compile a `MotionSpec` into a lucide-animated-shaped component:
      `Variants` consts per part, `useAnimation`, `forwardRef` handle, controlled-hover logic,
      `size` prop, and `cn` from `@/lib/utils`.
- [ ] `npm run registry` writes `public/r/{slug}.json` and `public/r/registry.json` (shadcn
      `registry-item` schema, `dependencies: ["motion"]`). Slugs are kebab-case, with the
      `-filled` suffix for Filled.
- [ ] Host: **`https://livecons.builtbymoro.com`**, so files are served at `https://livecons.builtbymoro.com/r/{name}.json`.
- [ ] Namespace: **`@livecons`** (checked 2026-11-09; not taken in shadcn's registry directory).
  - From day one, the full URL works with no setup:
    `npx shadcn add https://livecons.builtbymoro.com/r/bell.json`.
  - Until the listing below is merged, a developer can enable the short form by adding this to
    their `components.json`:
    `"registries": { "@livecons": "https://livecons.builtbymoro.com/r/{name}.json" }`.
  - Once the site is live, open a PR to `shadcn-ui/ui` that adds `@livecons` to the public
    registry directory, the way `@lucide-animated` is listed. After it merges,
    `npx shadcn add @livecons/bell` works for everyone with no setup.
- [ ] Copy actions in the panel export the **live, unsaved** state, which also covers the PRD's
      requirement that copied code is never stale.
- [ ] Snapshot test: generate the TSX for 10 icons, type-check it, and render it.

### Phase G — Quality bar and polish
Motion checklist that every **custom** or **reviewed** icon must pass:
1. It ends at rest; `normal` is the exact identity.
2. Duration is 0.3–0.6s for gestures, springs use bounce ≤ 0.35, and staggers are 0.08–0.2s.
3. Motion means something: it follows the object's real behaviour (a hinge, a direction, a pulse).
4. Nothing clips: the SVG has `overflow: visible` and motion stays within a ~2px bleed.
5. Stroke weight looks the same during scale.
6. Leaving mid-animation doesn't snap.
7. Reduced motion is respected.
8. Lined and Filled feel like the same gesture.

Other polish items:
- [x] Lined *Real Estate* SVGs are in (commit `9000902`, 23 icons). The normalizer now also maps
      near-black `#231F20` to `currentColor`. They still need re-ingesting, which happens in Phase A.
- [ ] **Lined and Filled get their own motion.** Each style is designed separately to fit its
      shapes and how the icon is used. For example, a Lined check *draws* its stroke, while a
      Filled check *pops* in, because a solid shape can't be drawn. The gesture should still
      read as the same idea across both. The panel shows a warning when one style has no
      motion yet. (Only 92 icons have the same path count in both styles, so motion is never
      copied across automatically.)

---

## 4. What changes in the repo

| File / area | Fate |
|---|---|
| `components/AnimatedIcon.tsx` | Replaced by `components/LiveIcon.tsx` |
| `lib/animation/presets.ts` | Replaced by `lib/motion/recipes/*` + `lib/motion/assign.ts` |
| `lib/types.ts` (`PathAnimation`, `VariantAnimation`, `ComponentAnimation`) | Replaced by `MotionSpec`; old types kept only for the migration script |
| `db/animations-registry.json` | Migrated to `db/motion/**.json`, then deleted |
| `app/icon/[...]/page.tsx` (949 lines) | Shrinks to a preview plus `<DialRoot mode="inline">`, and is reused by the detail dialog |
| `components/gallery/IconCard.tsx` | Rewritten as a hover-driven tile using the ref handle |
| `lib/codegen/index.ts` | Rewritten to compile specs to registry components |
| `lib/svg/labeler.ts` | Extended with part grouping and origin inference |
| New | `app/review/page.tsx`, `scripts/build-registry.ts`, `scripts/migrate-motion.ts`, `public/r/` |

## 5. Suggested order and checkpoints

1. **A + B (spike)**: render `bell`, `settings`, `arrow-up`, `heart` and `check` through
   `<LiveIcon>` with recipes, then compare them side by side with lucide-animated. *Checkpoint: does
   the feel match?*
2. **E (panel spike)**: get DialKit inline with spec ↔ config round-tripping on one icon. *Checkpoint:
   confirm the remount-on-recipe-change approach works.*
3. **C**: run auto-assignment over the whole library and curate on the contact sheet.
4. **D**: reworked gallery.
5. **F**: export and registry.
6. **G**: hand-tune the flagship icons, then the timeline stretch goal.

## 6. Decisions

- **Tweak panel**: public. Visitors get a copy of their custom motion; only the owner can
  change the defaults (see Phase E).
- **Lined vs Filled**: designed separately per icon (see Phase G).
- **Real Estate SVGs**: pulled from GitHub.
- **Registry host**: `livecons.builtbymoro.com`. **Namespace**: `@livecons` (see Phase F).
- **Flagship list**: Claude drafts it from the most-used UI icons; the owner adds or removes icons.
