# Branded dropdowns and DialKit sliders

All app-authored select fields now use `components/ui/Dropdown.tsx`, including the native selects in the current workspace, one-page studio, review sheet, and recorded workspace. `Display.Select` re-exports the same implementation. Import pack naming uses a free-text combobox from that module, replacing the browser datalist. Existing packs match the same slug identity as the importer.

Menus use the shared Central asset adapter in `components/ui/brand-icons.tsx`, Strichpunkt Sans, semantic light/dark tokens, purple selected states, counts, and contextual icons. The old `onepage/icons.tsx` path remains a compatibility export. CSS mask assets in `public/brand` were rendered from the installed Central chevron and check components in raw mode. UI history, workspace settings, management menus and DialKit menus share the menu surface and assets.

The shared `Controls.Slider` now renders **DialKit's exported Slider component**, including its drag gestures, bounds, keyboard controls and numeric editing. Existing size, stroke, duration and zoom callers therefore use the real control. Existing px/s formatters retain their units; numerical precision follows DialKit's step formatting. Sliders already inside DialRoot inherit the same theme. `app/globals.css` maps DialKit's theme variables to Livecons surfaces, text, borders, purple fill and handle colors, and monospace numeric values. The global DialKit stylesheet is loaded in the root layout so standalone/shared sliders work on every route.

## Interface review

Full mode. Scope: dropdowns, pack suggestions, shared sliders and existing DialKit sliders. Next.js 14, React 18, Tailwind semantic tokens, installed DialKit 2.1.0 and Motion. No new dependencies or gesture engine.

| Category | Evidence inspected | Result |
| --- | --- | --- |
| Typography | Menu labels/counts and slider values in light/dark desktop and 390×844 phone layouts | Brand sans and tabular monospace values applied |
| Surfaces | Fixed-choice menus, pack suggestions, mobile inspector, full DialKit panel | Shared menu surface; clipped/narrow menus avoided with fixed positioning and viewport bounds |
| Animations | DialKit drag/release, arrow-key changes, numeric editing, menu chevrons | Actual DialKit gestures retained; no staged option animations added |
| Icons | Pack/category/recipe menus, UI history, management and DialKit select assets | Shared Central adapter; selected check marks and chevrons use brand assets |
| Performance | Shared imports, fixed portal measurement/listeners, production bundle | Existing package reused; observers/listeners cleaned up on close |

| Severity | Location | Before | After | Why |
| --- | --- | --- | --- | --- |
| MEDIUM | `components/ui/Dropdown.tsx`, `Display.tsx`, `onepage/Library.tsx`, `Inspector.tsx`, `review/ReviewSheet.tsx`, both workspace implementations | Browser-owned select menus with inconsistent styling | Shared select control, themed menus, Central icons and explicit selection | Consistent surfaces and icon states across the app |
| MEDIUM | `onepage/Import.tsx` | Native pack datalist | Branded free-text combobox, existing pack details and matching normalized identities | Suggestions should communicate the same destination as the importer |
| MEDIUM | `components/ui/Controls.tsx`, `app/globals.css`, `app/layout.tsx` | Native range controls alongside DialKit sliders | Real DialKit sliders throughout; brand token mapping and responsive row sizes | Shared interaction behavior and accessible touch targets |
| MEDIUM | Dropdown portal and keyboard handling; app/layout keyboard maps | Native inputs implicitly insulated keyboard events and supplied popup placement | Arrow/Home/End navigation, typeahead, Escape/Tab dismissal, active descendant semantics, outside dismissal and viewport-aware placement | Replacing native controls must preserve usable keyboard and focus behavior |
| LOW | `brand-icons.tsx`, `UiHistoryChip.tsx`, menu surfaces and DialKit theme overrides | Mixed glyph families and menu radii | Shared assets/surface with existing content and actions | Match icon style, nested radii and project colors |

Considered but rejected:

- Styling only native `<select>` triggers: the open browser menus would still vary by OS and could not use the brand icons.
- Reimplementing DialKit's slider gesture: the installed package exports the real Slider, so duplicating it would make behavior drift.

## Verification

- TypeScript and a production build pass.
- Existing import and workspace export checks pass.
- Source inventory finds no native `<select>`, `<datalist>` or `type="range"` in app-authored components.
- Browser: pack selection by pointer and Home/End/Enter; recipe typeahead without triggering app shortcuts; Escape dismissal; free-text pack suggestions, normalized existing-pack matching and caret toggling; disabled styles; light/dark app and DialKit menu styling.
- Sliders: stroke step 0.25, minimum 0.75 and maximum 3; Enter numeric editing; pointer drag to 2.5 and restoration to 1.5; visible/accessibility units; themed stage zoom, stroke, duration and full DialKit panel controls.
- Phone: 390×844 layout, 44px slider rows, category menu and pack suggestions, inspector recipe menu flipping above its trigger. Measured bounds stayed within the viewport. Temporary viewport and theme changes were restored. No import or saved-motion writes were made.

Verdict: approve within the inspected scope. Not interactively verified: every recorded layout and standalone route, every DialKit preset/help menu action, real-device touch or pen input, and changing the OS reduced-motion setting. Historical/standalone consumers are type-checked through the shared components; reduced-motion CSS remains in place.

## Central UI icon contract

All app-owned UI icons now resolve through `components/ui/brand-icons.tsx` to the installed `@central-icons-react/square-filled-radius-0-stroke-2` family: 2px nominal stroke, 0px corner radius, sharp square geometry. Semantic named exports let older layouts use the same family; the UI source no longer imports Lucide. Per-control stroke overrides have been removed from the remaining legacy checkmarks. Imported icon packs and their preview/export artwork retain their own geometry.

The import style cards use Central glyphs, and custom use-case categories now have matching Central navigation glyphs for Communication, Users, Navigation, Business, Media, Files, General, Status and Brands. Embedded DialKit copy, confirmation, add, delete, help, panel and folder controls use scoped masks rendered from the same installed Central assets. Chevron transforms and copy confirmation states remain owned by DialKit. The selectors do not target artwork, easing curves, pivot diagrams or captured version previews.

Verification for the UI icon pass: TypeScript, production build and workspace export checks pass. Browser inspection covered Import, shared navigation, category icons, and the embedded copy/folder assets. Computed styles confirmed the Central copy/chevron SVG resources and the folder's expanded rotation. Older layouts are production/type checked; they were not all individually inspected in the browser.
