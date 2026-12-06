# Livecons

A motion-ready icon library. Browse 514 icons in Lined and Filled styles, author motion for each one, and export it as an animated React component or SVG.

**Live:** [livecons.vercel.app](https://livecons.vercel.app)

![Livecons icon library](.github/assets/screenshot.png)

## Features

- **Library.** Browse icons by use case (Brand, Devices, Finance, Interface, Travel and more), switch between Lined and Filled, search by name, category or tag, and filter by trigger: hover, click or loop.
- **Studio.** Open any icon to author its motion at the path level: pick a recipe, tune timing and easing with live dials, and preview it on a stage.
- **Review.** A motion review sheet for checking every icon's animation side by side before it ships.
- **Import.** Drop in folders of SVGs to add your own icon pack. Folder names become use cases, invalid SVGs are flagged, and every new icon gets a provisional motion spec you can refine.
- **Export.** Copy any icon as a ready-to-use animated React component or as plain SVG.

## Tech stack

- [Next.js 14](https://nextjs.org) (App Router), React 18, TypeScript
- [Motion](https://motion.dev) for the animation runtime
- [DialKit](https://www.npmjs.com/package/dialkit) for live motion tuning in the studio
- SVGO for normalising imported SVGs
- Tailwind CSS
- `tsx` scripts for ingestion, motion generation and verification

## Getting started

```bash
npm install
npm run dev      # http://localhost:3000
```

Import and category rename write to the local registries, so they are enabled on the local development server.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js development, production build and server |
| `npm run ingest` | Rebuild the built-in library from `source-icons/` |
| `npm run motion:generate` | Generate motion specs for icons that don't have one |
| `npm run motion:curate` | Apply authored storyboards to the pack |
| `npm run motion:filmstrip` | Render motion filmstrip previews |
| `npm run motion:check` | Verify curated motion |
| `npm run check:workspace` | Verify workspace exports |
| `npm run check:import` | Verify the icon pack import pipeline |

## Project structure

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

## Documentation

- [Product requirements](docs/product/prd.md) and the [motion system plan](docs/product/motion-system-plan.md)
- [Importing icon packs](docs/guides/import-packs.md)
- [Motion reference](docs/guides/motion-reference.md)
- [Brand controls](docs/guides/brand-controls.md)
