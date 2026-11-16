# Livecons — Product Requirements Document
### Stage 0 Pre-Planning Artifact · Product Thinking Engine

---

> [!NOTE]
> Evidence classifications used throughout:
> **PROVIDED** = stated by the user · **OBSERVED** = verified from project files · **INFERRED** = reasonably derived · **ASSUMED** = unverified working assumption · **UNKNOWN** = unresolvable without investigation

---

## 1. Problem Definition

### Problem Statement

A designer or design-system owner managing a custom icon library in Figma (SVG format) cannot currently apply, preview, or distribute motion behaviors alongside those icons in a systematic way.

The raw SVGs exist on disk — organized into **Lined** and **Filled** style variants across 12 categories, totaling approximately 441 icons per style (OBSERVED) — but they carry no semantic path labels, no animation metadata, and no interactive preview environment.

As a result:

- Motion cannot be authored at the path level because exported SVGs contain anonymous `<path>` elements with no identity.
- Consumers of the icon set (developers, designers) have no interactive environment to discover, evaluate, or copy animated icon code.
- Adding new icons later requires repeating the same cleanup and integration effort manually with no defined repeatable process.

They need a system that (1) prepares SVG assets for path-level animation, (2) provides a web platform to browse, animate, and export icons, and (3) supports the ingestion of additional icon libraries over time.

### Why Now

**PROVIDED**: The icon library currently exists only in Figma SVG form with no existing animation infrastructure.

**INFERRED**: The desire to distribute motion-capable icons — rather than applying motion directly in Figma — signals an intent to deliver icons as functional components inside product interfaces, not purely as design assets.

**HYPOTHESIS**: Motion is becoming an expected quality signal for production-ready design systems. This is a reasonable hypothesis but has not been validated with end-user research.

### Who Is Affected

**Primary:**
- **Library Author / Owner** — The user maintaining the Livecons icon set. Responsible for SVG preparation, motion authoring, and ongoing library expansion. Interacts with the platform both as a curator and a consumer. Frequency: recurring, as new icons are added.
- **Downstream Developers / Consumers** — Engineers integrating animated icons into product UIs. Need to browse icons by category, preview animations in context, and copy ready-to-use component code. Frequency: on-demand during product development.

**Secondary:**
- **Designers evaluating motion** — May use the preview platform to validate animation behavior against design intent before shipping to developers.
- **Future collaborators or licensees** — If the library is shared externally, they will interact with the platform as a discovery and documentation surface.

### Current Workarounds

**INFERRED** (not stated by user, requiring validation):

- Manually opening SVGs in a code editor and hand-labeling paths before writing any animation.
- Applying motion directly inside Figma using Smart Animate or prototype overlays — which produces non-exportable, non-reusable motion artifacts.
- Using general-purpose icon libraries (Heroicons, Feather, Lucide) that do not match the custom visual style, as a substitute for animated icons.
- Describing desired animation behavior in design specs and expecting developers to interpret and implement it without a live reference.

**Limitation of all workarounds**: None produce reusable, code-ready, path-level animated icon components. None provide a browsable platform for motion discovery and export.

---

## 2. Job Stories

* **When I export a batch of SVGs from Figma**
  I want the system to clean up the raw files, normalize their properties, and assign semantic labels to individual paths
  So I can author path-level animations without manually inspecting and renaming every SVG element.

* **When I want to define or tune an animation behavior for an icon**
  I want an interactive control surface where I can adjust motion properties (timing, easing, trigger, intensity) and immediately see the result applied to the real icon
  So I can make confident motion decisions without writing code speculatively or repeatedly rebuilding a preview environment.

* **When a developer needs an animated icon for a product interface**
  I want them to find the correct icon by category and style, preview its animated behavior, and copy a ready-to-use React component
  So I can reduce the time between design decision and working implementation.

* **When I acquire or design a new icon set for a specific project**
  I want to load that set into the platform as a named library without disrupting existing libraries
  So I can switch between icon sets contextually and keep the platform useful across different projects and use cases.

* **When a consumer wants to understand how an animation behaves across different contexts**
  I want the platform to display a live preview of the icon under different trigger modes (hover, click, loop), color schemes, and sizes
  So I can communicate motion intent precisely and reduce misinterpretation between design and engineering.

---

## 3. Risk & Complexity Breakdown

### A. Functional Edge Cases

**SVG path ambiguity at export time**
- Trigger: Figma exports a complex icon (e.g., a multi-part illustration) with merged paths, compound paths, or booleans that collapse multiple visual elements into one `<path>`.
- Expected behavior: The system must detect when a single exported path actually encodes multiple logical parts and either alert the author or provide a manual override for path segmentation.
- Consequence if mishandled: Path-level animations will apply to an unintended combined shape, breaking visual intent.
- Unresolved: There is no automated way to split already-merged SVG paths. This may require a manual Figma-side layer naming convention before export.

**Inconsistent SVG structure between Lined and Filled variants**
- Trigger: The same icon in Lined vs. Filled may have a different number of paths (e.g., the Lined bell has 2 paths; the Filled bell has 1 merged path).
- Expected behavior: The system should not assume structural equivalence between style variants of the same icon.
- Consequence if mishandled: A path-level animation authored for the Lined variant silently breaks when applied to the Filled variant.

**Empty or malformed SVG files**
- Trigger: An SVG export fails partially, producing a file with no paths, broken XML, or zero `viewBox`.
- Expected behavior: The ingestion process detects and reports broken files explicitly rather than silently ingesting an empty component.

**Icon name collisions across libraries**
- Trigger: A newly imported icon library contains an icon named identically to one in an existing library (e.g., both have `Home.svg`).
- Expected behavior: The system namespaces icons by library to prevent overwrite or silent collision.

**Large batch ingestion (100+ icons)**
- Trigger: Importing a full category or full library at once.
- Expected behavior: The system processes the batch without locking the UI; progress is visible; partial success is distinguishable from total failure.

**Animation property out of range**
- Trigger: User drags a timing slider to an extreme value (e.g., 0ms duration, 10,000ms delay).
- Expected behavior: The system enforces sensible minimum and maximum bounds with clear user feedback, not a silent crash or invisible animation.

### B. UX Confusion Points

**Path identity versus visual result**
- Confusion: Users authoring path-level animations may not understand which labeled path corresponds to which visual element in the icon, especially for abstract shapes.
- Consequence: They apply the wrong animation to the wrong element, discover the error only in preview.
- Required feedback: Hovering a path label should highlight the corresponding element in the live preview.

**"Lined" vs. "Filled" animation parity assumption**
- Confusion: Users may assume that an animation authored for a Lined icon is automatically available on the Filled variant.
- Consequence: Consumers copy a Filled icon component and discover it has no animation or an incorrect one.
- Required feedback: The UI must clearly communicate when an animation has been defined for one variant but not the other.

**Live preview trigger state ambiguity**
- Confusion: When the preview is set to "Hover" trigger mode, users interacting with controls may accidentally trigger the animation while trying to adjust it, conflating control interaction with preview playback.
- Required feedback: The trigger mode must be unambiguously separated from the editing interaction zone.

**Motion applied to icon vs. component wrapper**
- Confusion: Some micro-interactions (e.g., spring bounce on click) are applied at the component wrapper level, not at the SVG path level. Users may expect all animation to be path-level.
- Required feedback: The editor should clearly distinguish "component-level" from "path-level" animation scope.

**Library switching and active context**
- Confusion: When a user switches the active icon library, it may not be immediately clear which library's icons are currently displayed in the gallery.
- Required feedback: The active library must be persistently labeled in the UI with no ambiguity.

**Code export state**
- Confusion: If a user copies a code snippet before finalizing animation settings, the exported code may not reflect the latest configured state.
- Required feedback: The copy button must reflect the current live state of the animation configuration, not a cached snapshot.

### C. System Risks

**SVG path label durability**
- Dependency: Path labels assigned during SVG cleanup are stored separately from the original SVG file. If the SVG is re-exported from Figma without re-running the cleanup process, labels are lost.
- Risk: A re-export silently reverts icons to unlabeled state, breaking path-level animations without warning.
- Mitigation to investigate: Store label mappings as a persistent sidecar file or database record, and detect mismatches against the current SVG at ingestion time.

**Animation config and SVG structural drift**
- Dependency: Animation configurations reference specific path IDs. If an SVG's internal path count or order changes (e.g., Figma icon redesign), stored animations may target nonexistent or wrong paths.
- Risk: Silently broken animations for updated icons.
- Mitigation to investigate: Versioning of SVG structure at ingestion and change detection on re-import.

**Library-level growth and browser performance**
- Dependency: The web platform renders all icons in a category gallery simultaneously.
- Risk: Categories with 100+ icons (Interface currently has 130 — OBSERVED) may cause render jank or slow initial load in the browser.
- Mitigation to investigate: Virtualized scrolling, deferred rendering, or pagination for large icon grids.

**Code export format assumptions**
- Dependency: Generated code assumes the consuming project uses a specific framework (e.g., React with Framer Motion).
- Risk: If the consumer uses a different framework or animation library, the copied code is unusable as-is.
- Mitigation to investigate: Multiple export targets (React/Motion, plain SVG + CSS, Vue/Motion, Web Component).

**Icon library file system dependency**
- Dependency: The platform reads icons from a local or specified file path at ingestion time.
- Risk: If the source folder is moved, renamed, or reorganized, the platform loses the reference.
- Mitigation to investigate: Import icons into a managed internal store at ingestion time, decoupling runtime from file system state.

### D. Failure States

**Malformed SVG ingestion**
- Trigger: An SVG file has broken XML or missing `viewBox`.
- Manifestation: Component renders blank or throws a parse error.
- Impact: That icon is inaccessible in the gallery.
- Severity: DEGRADED (single icon, not system-wide).
- Recovery: Surface the broken file name in an ingestion error report; allow the user to skip or fix and re-import.

**Path label assignment failure**
- Trigger: Automated path analysis cannot determine semantic labels (e.g., fully merged paths).
- Manifestation: Icon is imported with no labeled paths; path-level animation editor shows an empty state.
- Impact: User cannot author path-level animations for that icon.
- Severity: DEGRADED.
- Recovery: Allow manual path label assignment from within the editor.

**Animation preview freeze or crash**
- Trigger: Extreme animation parameter values or a large number of simultaneous looping icons in gallery view overwhelm the browser animation runtime.
- Manifestation: Animations freeze, stutter, or cause tab unresponsiveness.
- Impact: User cannot preview or validate animations.
- Severity: BLOCKING.
- Recovery: Provide a "stop all animations" control; limit simultaneous auto-play in gallery mode.

**Code export stale state**
- Trigger: User modifies animation settings and then copies the code without the system updating the snippet.
- Manifestation: Copied code does not reflect the configured animation.
- Impact: SILENT — user may not discover the mismatch until integration.
- Severity: SILENT / DEGRADED.
- Recovery: Bind code export to a reactive state model so the snippet always reflects the current configuration.

**Library import collision (silent overwrite)**
- Trigger: A new library is imported containing icon names that match an existing library without namespace protection.
- Manifestation: Icons from the previous library are silently replaced.
- Impact: Existing animation configurations for overwritten icons may be lost.
- Severity: CRITICAL (data loss).
- Recovery: Warn before overwrite; namespace all icons by library identifier; never silently replace without user confirmation.

---

## 4. User Flows

### A. Primary Flow — SVG Cleanup & Path Labeling

This is the first required workflow. Without it, path-level animation is not possible.

1. User places exported SVG files in a source folder organized by category (Lined/Filled structure — OBSERVED as already in place).
2. User initiates the ingestion process from within the Livecons platform, selecting a source folder and target library name.
3. System parses all SVG files, runs SVGO normalization (remove Figma metadata, replace hardcoded colors with `currentColor`, enforce uniform `viewBox`).
4. System performs path analysis on each file: counts paths, estimates logical role of each path based on geometric heuristics (bounding box size, position, relative area).
5. System proposes semantic labels per path (e.g., `body`, `accent`, `line-top`, `line-mid`).
6. System surfaces icons where automatic labeling confidence is low, flagging them for manual review.
7. User reviews and confirms or corrects proposed labels per icon.
8. System saves finalized labeled SVGs and metadata to internal store.
9. System confirms successful ingestion: total icons processed, flagged icons, skipped icons.
10. User can now access the labeled icons in the gallery and animation editor.

### B. Primary Flow — Motion Authoring

1. User opens the gallery and navigates to an icon using category filter or search.
2. User selects the icon to open the animation editor.
3. Editor displays the live icon preview, the path list with labels, and the motion control panel.
4. User selects a path (e.g., `bell-body`) from the path list; the corresponding element is highlighted in the preview.
5. User selects an animation type for that path (e.g., Rotation, Translate, Scale, Stroke Draw, Opacity).
6. User adjusts motion parameters: duration, easing, delay, loop, intensity.
7. User sets a trigger mode: hover, click, or continuous loop.
8. The live preview immediately reflects the configured animation.
9. User repeats steps 4–8 for additional paths to choreograph multi-part animations.
10. User saves the animation configuration to the icon's record in the library.

### C. Primary Flow — Icon Discovery & Code Export

1. User opens the platform and selects the active icon library from the library selector.
2. User browses the gallery filtered by category, or uses instant search by icon name.
3. User identifies the desired icon and clicks to open its detail view.
4. Platform displays the icon in both Lined and Filled variants with their configured animations.
5. User selects the preferred style variant and trigger mode (hover / click / loop) using the preview controls.
6. User adjusts optional parameters (size, color, stroke width) using the customization panel.
7. The live preview updates in real time.
8. User clicks "Copy Code" to copy the ready-to-use React component with animation included.
9. The copied code reflects exactly the configured state at the time of copy.

### D. Alternate Flows

**New library onboarding**
- Entry: User has a new folder of SVGs for a different project.
- Divergence: User selects "Add Library" from the library selector, names the new library, and provides a source folder path.
- Changed behavior: Ingestion runs for the new library independently; existing library data is not affected; icons are namespaced to the new library.
- Completion: New library becomes selectable from the library switcher; previously active library remains unchanged.

**Icon without path-level animation (wrapper-only)**
- Entry: Some icons may not benefit from path-level animation (e.g., simple single-path icons).
- Divergence: User applies a component-level animation (e.g., spring bounce, rotation, shake) instead of per-path configuration.
- Changed behavior: Animation editor exposes a "Component Animation" tab separate from "Path Animations."
- Completion: Code export includes the component-level animation wrapper.

**Re-importing an updated icon**
- Entry: User updates an icon's SVG in Figma and re-exports it.
- Divergence: User re-runs ingestion for the specific icon or its category.
- Changed behavior: System detects that the SVG structure has changed (different path count or geometry). System warns the user that existing path labels and animation configurations may need review.
- Completion: User confirms the update, reviews label validity, and republishes the animation.

**Gallery discovery without animation authoring**
- Entry: A downstream developer opens the platform to find an icon.
- Divergence: User only uses search, category filter, preview, and code copy — does not interact with the animation editor.
- Completion: Developer copies the icon component code and closes the platform.

### E. Failure Flows

**Ingestion encounters broken SVG files**
1. User initiates ingestion of a source folder.
2. System detects one or more files with malformed XML or missing attributes.
3. System continues processing valid files.
4. System presents an ingestion summary: X icons imported successfully, Y icons failed with file names and error reasons listed.
5. User can dismiss the summary or click on a failed icon to inspect the issue.
6. User corrects the source file and re-runs ingestion for that specific file.

**Animation preview becomes unresponsive**
1. User enables loop animation across a large icon grid.
2. Browser performance degrades; animations stutter or stop.
3. User clicks "Stop All" (a persistent control in the gallery header).
4. All animations pause; the UI becomes responsive.
5. User continues with individual icon preview in detail view rather than gallery-wide playback.

**Library name collision on import**
1. User attempts to import a new library with the same name as an existing library.
2. System detects the collision before processing.
3. System displays a warning: "A library named [X] already exists. Continuing will overwrite its icons and animation configurations."
4. User is offered three options: Rename the new library, Merge (add new icons, skip conflicts), or Replace (overwrite all).
5. User selects an option and confirms.
6. System proceeds according to the confirmed choice.

---

## 5. Key Metrics to Track

**Ingestion quality**
- Path auto-label acceptance rate: Labels confirmed without correction ÷ total labels proposed. Indicates reliability of the automatic labeling heuristic.
- Manual label override rate: Icons requiring manual path correction ÷ total icons ingested. Indicates where the heuristic fails.
- Failed ingestion rate: Broken SVGs ÷ total SVGs processed. Indicates source quality and normalization robustness.

**Animation authoring engagement**
- Icons with configured animations ÷ total icons in library. Indicates library animation coverage.
- Average paths animated per icon. Indicates depth of motion authoring.
- Animation editor session length. Indicates whether the editing experience is efficient or laborious.

**Consumer-side utility**
- Code copy events per session. Indicates platform usefulness to downstream developers.
- Search-to-copy ratio: Searches that result in a code copy ÷ total searches. Indicates whether users find what they need.
- Library switch frequency. Indicates whether multi-library support is actively used.

---

## 6. Open Questions

**Path labeling approach**
- Should semantic path labeling be driven entirely by automated geometry analysis, or should the workflow require Figma layer naming conventions to be established before export? The latter would reduce ambiguity but requires the author to follow naming discipline in Figma. This is a product decision.

**Animation portability across style variants**
- When a motion configuration is authored for the Lined variant of an icon, should the system attempt to automatically apply the same configuration to the Filled variant? This requires structural equivalence, which cannot be guaranteed. Needs a product decision on whether to support "animation inheritance" with manual override or treat each variant as independent.

**Persistence and storage model**
- Where are animation configurations stored? Options include: local JSON sidecar files alongside SVGs, a local database, or a cloud-synced store. The choice affects portability, collaboration, and backup. Needs a product decision before engineering begins.

**Code export target(s)**
- What frameworks and animation libraries should the first version support? React + Framer Motion is the highest-probability target (INFERRED), but Vue, Web Components, and CSS-only exports may be needed by different consumers. Requires validation with intended consumers.

**Multi-library discovery and switching UX**
- When a user has multiple libraries loaded (e.g., Livecons + a client-specific set), should the platform support browsing across all libraries simultaneously, or strictly enforce one active library at a time? Each approach has implications for search, naming, and animation uniqueness. Needs a product decision.

**Icon versioning and animation config durability**
- When an icon's SVG source is updated (redesigned in Figma and re-exported), what is the policy for existing animation configurations that target now-stale path IDs? Options: auto-invalidate, partial preserve, manual review prompt. Needs a product decision before the re-import workflow is designed.

**Scale of initial motion authoring**
- With ~441 icons per style variant and 12 categories (OBSERVED), is the expectation that every icon receives a unique path-level animation, or that a subset of high-value icons gets custom animations while the remainder receive category-based generic wrappers? This determines the scope of the first release significantly. Needs a product decision.

---

> [!IMPORTANT]
> This is a Stage 0 pre-planning artifact. It establishes what problem exists, who is affected, what the jobs are, and where risk and complexity live. It does not constitute an engineering specification, sprint plan, or validated market analysis. The open questions in Section 6 should be resolved before solution design and implementation planning begin.

---

*Generated using the Product Thinking Engine — Stage 0*
*Icon library observed: Lined + Filled · 12 categories · ~441 icons per variant (OBSERVED from project folder)*
