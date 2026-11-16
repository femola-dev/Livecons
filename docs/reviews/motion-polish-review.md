# Motion polish review — 2026-11-13

Full review of the shared icon motion compiler, live playback, standalone React exports,
and deterministic filmstrip tool. Framework: Next.js 14, React 18, Motion 14.6; existing
Tailwind classes and SVG artwork are retained. This pass refines the existing per-icon
storyboards through shared timing rather than rewriting 1,029 saved specs.

## Reference and scope

Clicked through [Iconly's animation gallery](https://web.iconly.pro/animations), Alert,
and Arrow Actions. Studied the public bell, check, upload and download previews alongside
the repository's earlier frame study. Clicking an individual premium icon opens a Pro
access dialog. Asset bundling failed, so this follow-up makes no new frame measurements
or claims about their source implementation. No reference artwork or media is included.

The useful motion grammar is a brief anticipation, a decisive action, and a longer damped
settle. Directional parts disappear only while wrapping; shells and accents respond on
related beats. The existing amplitude pass already supplies substantial travel and tilt.

| Category | Evidence inspected | Result |
| --- | --- | --- |
| Typography | Root layout's existing font smoothing; review labels | Clear within motion preview scope; wider typography not reviewed |
| Surfaces | Review preview, SVG overflow, frame silhouettes | Clear in sampled previews; unrelated surfaces not reviewed |
| Animations | Recipes, compiler, playback, generated TSX; Upload and bells at 1×/0.1×; seven filmstrips | Three systemic issues addressed below |
| Icons | Lined/Filled bell previews; path ownership and all exports checked | Existing artwork retained; all 1,029 variants pass checks |
| Performance | Replay scheduling and cleanup; property timing compilation | Stale replay callbacks addressed; no new rendering dependency |

## Changes

| Severity | Location | Before | After | Why |
| --- | --- | --- | --- | --- |
| MEDIUM | `lib/motion/timing.ts`, `lib/motion/compile.ts`, `lib/motion/recipes.ts` | Even spacing gives anticipation and small settle frames equal weight; properties peak at different times | Explicit phase tracks for 16 expressive recipes; synchronized scale/rotation peaks; a 4% invisible directional wrap; editable authored geometry/easing | Contextual movement reads clearly when the main action has priority and connected properties agree |
| MEDIUM | `lib/motion/compile.ts` | Multi-frame gestures restart from their first rest value during an interrupted return; return lasts 250 ms | Current-value wildcard at the start of eligible nonlooping tracks; 200 ms ease-out return | Interruptible animations avoid a visible snap on rapid re-entry |
| MEDIUM | `components/LiveIcon.tsx`, `lib/codegen/spec.ts` | A queued replay can fire after stop, another replay, a spec change, or unmount | Cancel pending animation frames on live playback changes and cleanup; standalone exports cancel on stop/replay/unmount | The icon follows the latest interaction instead of restarting unexpectedly |
| LOW | `scripts/curation/filmstrip.ts`, `scripts/check-curated-motion.ts` | Filmstrips assume uniform timing and omit root stroke drawing; checks do not cover phase tracks | Filmstrips sample compiled property timing and root drawing; checks validate tracks, loop/delay/speed parity, parameter limits, and editable easing | Review evidence must represent the motion actually shipped |

## Considered but rejected

| Location | Candidate | Rejected because |
| --- | --- | --- |
| Recipe amplitudes and saved storyboards | Increase every angle and scale again | Existing expressive travel and overshoot are already substantial; equal spacing was obscuring them. More amplitude would distort strokes and separate parts further |
| `db/motion/**` | Regenerate all saved defaults | Shared phase timing improves expressive gestures without overwriting owner edits or the ten original hand-tuned examples |
| UI controls and navigation | Apply the expressive gestures throughout the interface | These are exportable icon demonstrations. Repeating expressive motion on routine controls would add attention cost outside the requested scope |

## Verification

- `node --import tsx scripts/check-curated-motion.ts`: passes for 541 icons, 1,029 variants,
  and 1,726 parts, including standalone TSX syntax, path ownership, reduced-motion output,
  10% timing, classic pacing, variable frame counts, and per-property loop/stagger parity.
- `node --import tsx scripts/check-workspace-export.ts`: passes appearance parity, both
  styles, all four triggers, numeric component names, and generated TSX checks.
- `npx tsc --noEmit --incremental false`: passes.
- `NEXT_DIST_DIR=.next-motion-validation npm run build`: production compilation, type
  validation, and all routes pass. Network access was needed for the existing Google font.
- Local `/review`: replayed Upload and expressive Notification Bell at 0.1×, checked
  Lined/Filled previews and the protected original Alarm Bell. Read live SVG transforms
  during the bell's strike and the upload's settle.
- Deterministic 100 ms filmstrips: Upload, Checkmark, Notification Bell, Heart, Magic Wand,
  Bar Chart Up, Stars. Checked anticipation, action, follow-through, and final silhouettes.
- `git diff --check`: passes.

Not interactively verified: changing the operating system's reduced-motion preference
mid-gesture. Reduced-motion compilation is covered across the complete catalog. Two-frame
physics springs in static filmstrips remain an eased approximation; expressive multi-frame
tracks use the same compiled duration and normalized timing as the live renderer.

Verdict: **Approve** within this scope, with the interactive OS preference check above
unverified. No actionable findings remain from the inspected motion paths.
