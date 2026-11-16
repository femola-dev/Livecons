# Livecons UI review

Independent review by the UI review agent, 12 November 2026. This report describes the source inspected before the new workspace implementation. Findings are implementation requirements, not a claim that the replacement has already been verified.

## Scope

Full review of the consumer path: discover an icon, select a style, preview/customize, and export. Framework: Next.js 14, React 18, Tailwind CSS with shared CSS custom properties, Lucide controls, and Motion. Inspected the gallery entry point, ten layout explorations, shared gallery state/modules/cards, header, shared controls, Motion Studio, code generator, and discovery requirements in `livecons_prd.md:238`. Owner ingestion and motion persistence are outside the implementation recommendation.

| Category | Evidence inspected | Result |
| --- | --- | --- |
| Typography | Gallery headings, module labels, selected name truncation, global antialiasing, count numerals | Existing antialiasing and tabular numerals are appropriate; recommendation to compact the hierarchy is included under surfaces |
| Surfaces | Header, layout switcher, Browse/Workspace/Customize, color swatches, category rows, card actions | Four findings: competing layouts, fragmented customization/export, small hit areas, unavailable-data feedback |
| Animations | Stage, Glyph, LiveIcon, press CSS, shared copy feedback | Three findings: inaccurate trigger preview, false copy confirmation, press scale |
| Icons | CurrentColor glyph paths, control icon library, copy/tune affordances | Clear: one control library and currentColor; target size is included under surfaces |
| Performance | Tailwind transitions, global press CSS, gallery filtering and rendering | No transition-all or indiscriminate will-change found in reviewed files; motion-at-scale requires browser verification |

## Recommended single-screen structure

Use one stable workspace with a compact header, category rail, searchable grid, and a docked inspector. Retain the existing theme tokens and component language. The left-to-right flow is **find → preview/customize → copy**. Keep the selected icon and search/filter context when moving between inspector modules. A module selector should expose Appearance, Motion, and Code without replacing the entire workspace. Keep one clear primary export action visible below the inspector. Library-wide filtering must be labelled separately from the selected icon's playback configuration.

The category rail can collapse when space is scarce. At narrow widths, show one work area at a time with clear Library/Inspector controls and a way back to the same results; avoid stacking three tall panes before export. Advanced owner authoring can remain a secondary Studio action.

## Findings

### Clear hierarchy and stable surfaces

| Severity | Location | Before | After | Why |
| --- | --- | --- | --- | --- |
| MEDIUM | `app/page.tsx:20`, `components/gallery/LayoutSwitcher.tsx:34`, `components/gallery/LayoutSwitcher.tsx:121`, `components/gallery/layouts.tsx:60` | Ten layout choices and numeric shortcuts compete with the icon task; default Browse spends substantial vertical space on its introduction | Render one workspace; use a concise title and meaningful module controls; remove the persistent layout exploration dock from the primary path | Stable structure reduces orientation cost and returns the viewport to the library and inspector |
| MEDIUM | `components/gallery/modular-layouts.tsx:94`, `components/gallery/modular-layouts.tsx:339`, `components/gallery/modules.tsx:435` | Appearance is available in one exploration, motion information in another, and tuning opens another route | Keep the selected icon, preview, appearance, motion, and export in a shared inspector; retain advanced authoring as a secondary action | The required discovery/customization/export job should preserve selection and context |
| MEDIUM | `components/gallery/modules.tsx:242`, `components/gallery/modules.tsx:478`, `components/gallery/IconCard.tsx:44`, `components/ui/Button.tsx:20` | Category rows are 32–36px, swatches 28px, card actions have a 36px hit area, and small buttons are 32px | Provide 40px desktop targets and 44px touch targets in the replacement workspace; prevent hit areas from overlapping | Minimum hit area: small dense controls increase misclicks and make touch operation difficult |
| MEDIUM | `components/gallery/useGallery.ts:25`, `components/gallery/useGallery.ts:35`, `components/gallery/parts.tsx:73` | Failed API loading is logged to the console and eventually looks like an empty library/search | Surface an error message with Retry; reserve No results for a successful request with no matching icons | Clear state feedback lets users recover instead of changing irrelevant filters |

### Trustworthy preview and confirmation

| Severity | Location | Before | After | Why |
| --- | --- | --- | --- | --- |
| HIGH | `components/gallery/modules.tsx:418`, `components/gallery/modules.tsx:422`, `components/gallery/parts.tsx:106`, `lib/codegen/spec.ts:12`, `lib/codegen/spec.ts:68` | Appearance-adjusted code is displayed while Copy generates default code; color is not part of generator options; authored path stroke widths can override the supplied stroke | Derive displayed code and copied code from one configuration including size, color, stroke, style, and motion; ensure stroke override matches LiveIcon precedence | Trustworthy feedback: a ready-to-use export must represent the configured preview; the PRD explicitly requires exact configuration parity |
| MEDIUM | `components/gallery/parts.tsx:106`, `components/gallery/parts.tsx:107`, `components/gallery/IconCard.tsx:91`, `components/studio/MotionStudio.tsx:114` | Copy immediately displays success without awaiting Clipboard API completion | Await writeText, show Copied only on success, and show a recoverable error or manual-copy route on failure | Confirmation must describe the actual outcome, especially for the primary action |
| MEDIUM | `components/gallery/modules.tsx:319`, `components/gallery/modules.tsx:333`, `components/gallery/parts.tsx:156`, `components/gallery/useGallery.ts:64` | Stage plays any non-loop recipe on hover/selection, while click has no dedicated Stage click handler; the trigger filter includes icons with no matching spec | Separate explicit Replay from trigger testing; honor hover/click/loop in the selected preview and filter only by the actual spec | Motion restraint and accurate feedback: users evaluating triggers need the preview to demonstrate the exported behavior |
| LOW | `app/globals.css:166` | Shared press feedback scales to 0.97 | Use the skill's 0.96 press scale with explicit transition properties and reduced-motion treatment | Scale on press: align the shared tactile response with the established skill guidance |

### Keyboard predictability

| Severity | Location | Before | After | Why |
| --- | --- | --- | --- | --- |
| MEDIUM | `components/gallery/parts.tsx:330`, `components/gallery/LayoutSwitcher.tsx:99`, `components/ui/Controls.tsx:37` | Global arrows change selection whenever focus is not in a text field; radio groups use button markup without directional keyboard behavior | Scope gallery arrow handling to the result area, avoid intercepting module/control keys, and provide native select or complete radio/tab key behavior | Predictable keyboard navigation prevents unrelated controls from changing the selected icon |

## Considered but rejected

| Location | Candidate | Rejected because |
| --- | --- | --- |
| `components/gallery/modular-layouts.tsx:189` | Use the floating Canvas exploration as the default | Floating panels consume space around the icon while making multi-icon browsing secondary; the primary consumer path benefits from a stable grid and inspector |
| `components/gallery/modular-layouts.tsx:444` | Require Guided questions before showing results | Search and categories already provide direct discovery; mandatory questions add steps for users who know an icon name |
| `components/gallery/modules.tsx:40` | Add stronger shadows or new bright surface colors | The shared theme and purple selection states already establish hierarchy; structural simplification is more valuable than extra elevation |

## Verification and verdict

Read-only checks executed with `rg -n` and `nl -ba`/`sed` against the files listed above; the listed code paths and discrepancies were confirmed in source. Reviewed the discovery flow in `livecons_prd.md:238` against the implementation.

**Not verified by this agent:** browser hover/focus/active/loading/empty/error behavior, clipboard permission failure, narrow viewport layout, dark theme contrast, motion at 10% speed, and the replacement workspace. The implementing agent must verify the new result.

**Baseline verdict: Block.** The export mismatch is a HIGH finding. The replacement should not be approved until preview/code/copy parity is verified. Unverified browser checks are listed above.

## Implementation and verification

The primary `/` route now renders one workspace. The baseline findings above are historical evidence; the replaced layout explorations are no longer part of the consumer entry point. Existing owner Review/Import and advanced Studio routes remain available separately.

| Category | Evidence inspected in the replacement | Result |
| --- | --- | --- |
| Typography | Desktop and mobile screenshots; title, result labels, tabular counts, code and dimensions | Clear within the primary workspace |
| Surfaces | Desktop at 1440×900, mobile at 390×844, category collapse, setup preferences, saved results, inspector overlay | Clear; mobile header overflow found during testing and corrected |
| Animations | Hover/click/loop/mount code paths, preview controls, pause, native reduced-motion support inherited from LiveIcon | Trigger behavior corrected; 10% playback inspection not verified |
| Icons | Outline controls, selected state, bookmarks, Filled assets containing stroked paths, 3× preview dimensions | Clear; Filled export preserves authored stroke widths |
| Performance | Production build, 72-icon initial render with Show more, independent panel scrolling, explicit transitions | Build passed; no full performance benchmark performed |

### Changes delivered

| Severity | Location | Before | After | Why |
| --- | --- | --- | --- | --- |
| MEDIUM | `app/page.tsx:6`, `components/workspace/IconWorkspace.tsx:178`, `components/SiteHeader.tsx:18` | Ten layout explorations and primary admin navigation interrupt the icon flow | One viewport workspace; secondary Manage menu; Browse → Customize → Export shortcuts | Stable hierarchy preserves the browsing context |
| MEDIUM | `components/workspace/IconWorkspace.tsx:222`, `components/workspace/IconWorkspace.tsx:241`, `components/workspace/WorkspaceTile.tsx:10` | No consistent personal setup or saved-icon workflow | Optional category/inspector panels, compact grid, saved icons, remembered local setup, fallback category navigation when the rail is hidden | Modules adapt to user needs while keeping navigation available |
| MEDIUM | `components/workspace/IconWorkspace.tsx:273`, `components/workspace/IconWorkspace.tsx:280` | Customization, motion, and export were spread across layouts and routes | Appearance, editable Motion, and Code modules share one selection and a persistent export footer | Reduces context switching; motion edits are explicitly session-only |
| HIGH | `lib/codegen/spec.ts:72`, `lib/codegen/spec.ts:192`, `lib/codegen/svg.ts:5`, `components/workspace/IconWorkspace.tsx:60` | Copied defaults could differ from the preview | Displayed/copied/downloaded code share one generated value; size, color, stroke, style, and edited motion are included; SVG is explicitly static; numeric icon names receive a valid component identifier | Export parity restores trust in the primary action |
| MEDIUM | `components/workspace/IconWorkspace.tsx:157` | Copy success was reported before completion | Await clipboard success; show a recoverable message and offer download/code alternatives on failure | Feedback describes the actual result |
| MEDIUM | `components/workspace/IconPreview.tsx:11`, `components/gallery/useGallery.ts:72` | Selected preview and trigger filtering did not honor the configured trigger | Preview handles hover/click/loop/mount, explicit Replay and pause; filter requires an actual matching spec | Accurate motion evaluation |
| MEDIUM | `components/gallery/useGallery.ts:27`, `components/workspace/IconWorkspace.tsx:253` | Network failure looked like an empty library | Distinct loading, retryable error, empty-search, and empty-saved states | Users receive a relevant recovery path |
| MEDIUM | `components/workspace/IconWorkspace.tsx:95`, `components/workspace/IconWorkspace.tsx:100`, `components/workspace/IconWorkspace.tsx:273` | Global shortcuts could interfere with controls; mobile focus could escape | Scoped J/K stepping, modal shortcut suppression, focus containment/restoration, breakpoint cleanup, roving tabs with Arrow/Home/End | Predictable keyboard and responsive behavior |
| LOW | `app/globals.css:166`, `app/globals.css:249`, `components/ui/Theme.tsx:63` | Small control targets and 0.97 press feedback | Workspace buttons/selects are at least 40px on desktop and 44px on small screens; shared press scale is 0.96; native duplicate search clear affordance suppressed | Consistent tactile feedback and comfortable targets |

### Checks run

- `npm run check:workspace`: passed against the actual Airbnb mixed fill/stroke asset, both styles, size/color/stroke export settings, all four trigger code paths, numeric icon names (3D Cube), and generated TSX syntax.
- `NEXT_DIST_DIR=.next-verify npm run build`: passed, including Next.js type checking and production compilation. The existing Google font dependency required network-enabled execution.
- `npx tsc --noEmit`: passed.
- `git diff --check`: passed.
- Browser: searched Bell, selected Alarm Bell, changed size/color, confirmed displayed React code exactly matched the clipboard; changed motion trigger/recipe and navigated tabs with ArrowRight.
- Browser: saved an icon, hid the category rail, verified fallback category/Saved controls, changed density, and reloaded to confirm setup persistence.
- Browser: tested 390×844 library and inspector, 64px icon with a true 192px 3× preview, focus wrap, Cmd+K suppression during the dialog, and resizing to desktop with scroll-lock cleanup. Final mobile document width was exactly 390px, with no horizontal overflow.
- Browser: inspected light/dark and empty-search states; verified Filled React and SVG preserve 1.5px authored stroke after a 3px Lined setting; SVG clipboard matched displayed code and the SVG download completed.

**Final verdict: Approve for the primary workspace scope.** No known actionable findings remain in that scope. **Not verified:** injected network failure/Retry, clipboard-denial handling, animation playback at 10% speed, a full screen-reader pass, and performance benchmarking. Owner tools and legacy standalone layouts were not re-reviewed as part of the replacement acceptance.
