# Page 15: SVG pack import

The new flow lives directly in **One-page studio (15/15) → Import** at `/?ui=one-page&view=import`.
It replaces the old ingestion statistics and Re-run import action. It is built from the studio's own modules (`components/onepage/Import.tsx`, state in `useImportDraft.ts`): the rail shows the three steps and the destination pack, the centre surface holds the current step, and the inspector shows a running summary or the selected file's details. `/ingest` redirects here. The existing navigation, layout, library selector, inspector defaults, and saved motion edits are retained.

1. Name a pack (or add to an existing uploaded pack), choose Lined or Filled, and optionally set a default use case.
2. Choose SVG files or a folder, or drop files. Style folders are detected automatically. Limits: 500 files, 256 KB per file, 10 MB total.
3. Review and edit names, styles, and suggested use-case categories. Suggestions come from category folders and filenames; unmatched artwork uses the default use case or remains Uncategorized.
4. Resolve or remove invalid SVGs and duplicates; update the preview after edits; then import.
5. Explore the pack or review its animations in Page 15’s existing Library and Review tabs. There is no page navigation. Import drafts survive switching tabs.

Every icon/style gets a provisional, editable MotionSpec through the existing name/geometry assignment, expressive recipes, timing, compiler, LiveIcon renderer, and React export system. The assigned gesture is then paced with `paceSpec` (`lib/motion/expressive.ts`), the same tempo lift the hand-authored Livecons storyboards use, so an imported icon runs for about 0.75–1.3 s like the rest of the library instead of the assignment's 0.45–0.7 s working tempo. Looping motion keeps its own rhythm. No skill interpreter or second animation engine is added. Suggestions stay Auto until reviewed. Geometry accounts for SVG arc extrema, and filled artwork never gets stroke drawing.

Plain SVG paths and basic shapes, rounded rectangles, inherited presentation attributes, inline presentation styles, flattenable transforms, solid colors, stroke caps/joins, and fill rules are supported. Unsupported text, masks, gradients, external references, active content, transparency, and presentation features produce file errors. Artwork is fitted to a 24-unit canvas without distorting its aspect ratio.

Uploads merge into the registries and use separate SVG/motion namespaces. Existing styles, owner edits, Universal Icons naming, and original motion file paths remain compatible. Duplicate styles and slug collisions are blocked. Failed writes restore the original files. The source ingestion script retains uploaded libraries. Importing and saving are available on the local development server.

Verification:

- `npm run check:import`: isolated preview/import, categorization, validation, collisions, mixed styles, namespace isolation, motion round trips, owner-edit preservation, arc pivots, filled-path drawing guard, React/SVG export, and write rollback.
- `npm run check:workspace`: shared export regressions pass.
- `node --import tsx scripts/check-curated-motion.ts`: 541 original icons, 1,029 styles, 1,726 parts, and 10 protected originals pass.
- TypeScript, `git diff --check`, and production build pass.
- Browser on port 3020, Page 15: name/style setup, SVG file chooser, invalid artwork, category correction, preview, actual temporary three-icon import, draft persistence across tabs, in-page Library/Review handoffs with the imported pack selected, Auto status, and 0.1× replay. Temporary pack removed afterward; original registries retained.

Interface inspection uses the existing Tailwind tokens and Page 15 Central icons / Pressable controls. Typography, selected style surfaces, loading/error states, icon previews, and success actions were inspected in the desktop browser. A separate modal and a second import engine were rejected because the flow belongs in the existing Import tab and shared motion system. Unverified: interactive mobile layout, a complete 500-file upload, and arbitrary uploaded artwork. Auto motion deliberately requires review.
