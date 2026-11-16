# Livecons

Motion-ready icon platform: browse icons, author per-icon motion, and export animated React components.

```bash
npm install
npm run dev
```

## Where things live

| Folder | What it holds |
| --- | --- |
| `app/` | Next.js routes: home page, `/icon/...` studio, `/review`, `/spike`, `/ingest`, and `app/api/*` endpoints |
| `components/onepage/` | The one-page studio, the default home UI (Library, Stage, Inspector, Import) |
| `components/workspace/` | The floating workspace UI |
| `components/gallery/` | Gallery state (`useGallery`) and shared gallery modules and parts |
| `components/history/` | Frozen ports of every earlier home-page UI, switchable from the UI history chip |
| `components/studio/` | Motion studio page and the DialKit panel bridge |
| `components/review/`, `components/spike/` | Motion review sheet and the spike studio |
| `components/icon/` | Icon renderers: `LiveIcon` (motion specs) and `AnimatedIcon` (legacy presets) |
| `components/site/` | Site header |
| `components/ui/` | Shared controls, theme and the Central UI icon adapter |
| `lib/motion/` | Motion types, recipes, timing, compiler and spec storage |
| `lib/import/` | Icon pack import pipeline |
| `lib/svg/`, `lib/codegen/` | SVG normalising and labelling, React and SVG export |
| `lib/db/`, `lib/animation/` | Registry access and legacy animation presets |
| `lib/utils/` | `cn` and `slugify` |
| `scripts/` | Ingest, motion generation and curation; `scripts/checks/` holds the verification scripts |
| `db/` | Icon, library and animation registries plus per-icon motion specs in `db/motion/` |
| `source-icons/` | Raw Lined and Filled SVGs read by `npm run ingest` |
| `public/` | Normalised icons, brand glyphs and fonts |
| `docs/product/` | PRD and planning documents |
| `docs/guides/` | Working guides: import packs, motion reference, brand controls |
| `docs/reviews/` | Dated review reports |

## Scripts

| Command | Does |
| --- | --- |
| `npm run ingest` | Rebuild the built-in library from `source-icons/` |
| `npm run motion:generate` | Generate motion specs for icons without one |
| `npm run motion:curate` | Apply authored storyboards to the pack |
| `npm run motion:filmstrip` | Render motion filmstrip previews |
| `npm run motion:check` | Verify curated motion |
| `npm run check:workspace` | Verify workspace exports |
| `npm run check:import` | Verify the pack import pipeline |
