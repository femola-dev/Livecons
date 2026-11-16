# Folder-based icon pack import

Open **One-page studio → Import** at `/?ui=one-page&view=import`. `/ingest` redirects here.

1. Enter the icon pack name and select Lined or Filled. A matching uploaded pack is detected automatically, including case and spacing differences that resolve to the same slug. A status card makes the destination clear. Built-in packs remain protected.
2. Drop multiple use-case folders together, choose a folder, or add folders through repeated selections. A parent folder containing category subfolders also works. The nearest folder name becomes each icon’s use case, preserving custom names such as Customer Support. Lined, Outline, Filled and Solid wrappers are ignored for categorization; the selected style applies to the batch. Loose SVGs remain Uncategorized without filename guessing.
3. Review the folder groups and edit a use-case name for all icons in a folder. Each group shows the final `Pack / Use case / Icon` structure and whether it joins an existing use case. Individual names, use cases and styles remain editable through the file inspector. Update the preview after edits.
4. Review counts distinguish files ready to add, files already imported, and issues. Reimported icon/style combinations are skipped, retaining original artwork and saved motion; different styles are added to the same icon. Storage-slug conflicts between different icon names and invalid SVGs must be resolved or removed. Nothing is saved until the final action.
5. Open the pack in Library or Review without navigating away. Select a use case in Library, then choose **Rename use case**. Its icons and saved motion migrate together. Bookmarks and unsaved studio edits in the current session follow the new IDs. Original folder names remain aliases so later imports join the renamed use case.

Limits: 500 SVGs, 256 KB per file, 10 MB total. The chooser offers one folder at a time because native multi-directory selection varies by browser; multi-folder drag-and-drop and repeated folder selections are supported. Directory reading drains every browser batch and ignores non-SVG files. Deep/oversized trees produce a clear error.

Every new icon/style gets a provisional editable MotionSpec through the shared name/geometry assignment, expressive recipes, pacing, compiler, LiveIcon renderer and React export system. Suggestions stay Auto until reviewed. Existing custom and reviewed motion is preserved. No new motion engine is introduced.

Plain SVG paths and basic shapes, rounded rectangles, inherited presentation attributes, inline presentation styles, flattenable transforms, solid colors, stroke caps/joins and fill rules are supported. Text, masks, gradients, external references, active content, transparency and unsupported presentation features produce file errors. Artwork is fitted to a 24-unit canvas without distortion.

Uploads merge into the registries and use separate SVG/motion namespaces. Import and rename prepare all changes before writing; a failed write restores original contents, including moved motion files. SVG URLs remain stable when a use case is renamed. Import and rename are enabled on the local development server.

## Verification

- `node --import tsx scripts/checks/import.ts`: folder inheritance, custom names, style wrappers, multi-folder traversal and >100-entry batches, limits, same-name pack merging, idempotent reimports, additional styles, category rename/aliases, owner motion preservation, namespace isolation, SVG validation, slug collisions, export parity, and import/rename write rollback.
- `node --import tsx scripts/checks/workspace-export.ts`: shared export checks.
- `node --import tsx scripts/checks/curated-motion.ts`: original curated motion and protected examples.
- `./node_modules/.bin/tsc --noEmit --incremental false` and a separate production build.

Interface uses existing Tailwind tokens, Page 15 Central icons and Pressable controls. No new styling or animation engine. Native multi-folder drag-and-drop is additionally covered by directory-entry regression fixtures; native OS folder selection behavior depends on the browser.

Browser verification on port 3020: automatic matching of an existing pack, repeated folder selections, nested custom use cases, bulk rename before import, per-icon inspector, a complete temporary two-icon import, Library rename to Conversations, reimport through its original Communication folder, and a later Customer Support import that added one icon while skipping the existing one. The temporary pack was removed afterward; all 566 original icon entries and both library records were compared with their pre-test snapshots and are unchanged. A three-folder preview was also checked and cleared without importing.

Not interactively verified: native multi-folder drag-and-drop, a full 500-file upload, and phone-size layouts. Multi-folder traversal, batch draining, and limits are covered by isolated regression fixtures. Native multiple-directory selection returned only the first folder in the test browser, so the chooser explicitly offers one folder and the flow supports repeated additions.
