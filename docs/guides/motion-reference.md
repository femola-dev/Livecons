# Motion reference: what makes reference packs feel expressive

Follow-up, 2026-11-13: the expressive recipes now have coordinated, nonuniform phase
timing in `lib/motion/timing.ts`. Wind-ups are brief, actions arrive early, and the remaining
time belongs to follow-through. Per-property tracks align scale with rotation and keep an
arrow invisible during its wrap. Studio easing, durations, delays, and classic pacing remain
editable. See [the implementation review](motion-polish-review.md) for scope and verification.

Measured 2026-11-12 from Iconly's animated set (web.iconly.pro/animations, AI category
`category_id=97` plus Alert, Arrow, Audio, Banking, Cloud and others, ~40 icons). The site ships
pre-rendered GIFs, so each one was decoded frame by frame in the browser and measured for ink
bounds, travel and coverage. Only the *motion grammar* is borrowed here. No artwork, files or
timing curves were copied.

## Measurements

| | Reference packs | Livecons v1 (before) | Livecons v2 (now) |
|---|---|---|---|
| Gesture length | 1.0–1.5 s (50 fps) | 0.35–0.7 s | 0.75–1.3 s |
| Travel | 20–45% of icon size | ~5% | 20–35% (`through`), ~10–15% (`bounce`) |
| Scale overshoot | 1.15–1.30 | 1.04–1.07 | 1.12–1.30 |
| Tilt / swing | 15–30° | 5–8° | 12–30° |
| Settle | 2–3 damped swings | none or one | 2–3 damped swings |

## The grammar (three acts)

1. **Anticipation (0–25%)**: a counter-move against the action, or a squash to ~85–90%.
   Strokes retract, and accents shrink to dots.
2. **Action (25–60%)**: one large, legible move. Arrows and travellers *leave the frame and come
   back from the other side*. Lines erase and redraw. Lids flip wide. Accents spin back in
   oversized.
3. **Settle (60–100%)**: overshoot, then 2–3 decaying swings back to the exact rest pose.

Recurring devices:
- **Exit and re-enter**: upload/download arrows, send/plane, rocket, vehicles.
- **Draw-off/draw-on**: checkmarks, slashes and content lines erase through their far end and
  then redraw.
- **Accent lifecycle**: sparkles, dots and badges vanish, spin in and pop to ~130%.
- **Container reaction**: the tray, box or frame squashes at the moment the content acts.
- **Squash and stretch with volume kept**: when one axis shrinks, the other grows.

## How it maps onto Livecons

- Every recipe in `lib/motion/recipes.ts` has an **Expressive** toggle (three-act keyframes).
  Specs saved before v2 have no flag and keep their classic keyframes. Your 10 hand-tuned
  originals are unchanged.
- `nudge` has **Mode: bounce | through**. `through` is exit and re-enter, used for moving parts
  and for travelling objects.
- `burst` is a new recipe for accents.
- `scripts/curation/author.ts` → `energize()` scales storyboard amplitudes and `pace()` sets
  durations into the measured ranges, and a **Container reaction** part is added automatically
  where a still container surrounds the moving part.
- `npm run motion:filmstrip -- out.html "Interface/Upload" …` renders deterministic frame
  strips for review, independent of browser timing.
