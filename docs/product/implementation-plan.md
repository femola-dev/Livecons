# Livecons — Implementation Plan

## Stack
- **Framework**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **Animation**: Framer Motion
- **Storage**: Local JSON files in `db/` directory (git-trackable)
- **SVG Processing**: Custom Node.js ingestion script using `svgo` + `cheerio`
- **Code Gen**: React component templates with Framer Motion

---

## Project Structure

```
livecons-app/
├── app/                          # Next.js App Router
│   ├── page.tsx                  # Gallery / home
│   ├── icon/[library]/[category]/[name]/page.tsx  # Icon detail / editor
│   ├── ingest/page.tsx           # Ingestion wizard
│   └── layout.tsx
├── components/
│   ├── gallery/                  # IconGrid, IconCard, CategoryFilter, SearchBar
│   ├── editor/                   # PathList, MotionControls, LivePreview, CodeExport
│   ├── ingest/                   # IngestionWizard, IngestionReport
│   └── ui/                       # Shared primitives (Button, Slider, Badge…)
├── lib/
│   ├── svg/                      # SVG parser, normalizer, path analyzer, labeler
│   ├── animation/                # Animation config types, preset definitions
│   ├── codegen/                  # React/Framer Motion code generator
│   ├── db/                       # JSON db read/write helpers
│   └── store/                    # Zustand global state
├── scripts/
│   └── ingest.ts                 # CLI ingestion runner (node --loader ts-node/esm)
├── db/
│   ├── libraries.json            # Library registry
│   ├── icons/                    # {library}/{category}/{name}.json — per-icon metadata
│   └── animations/               # {library}/{category}/{name}.json — animation configs
├── public/
│   └── icons/                    # Processed SVG files copied here at ingestion time
└── tailwind.config.ts
```

---

## Implementation Phases

### Phase 1 — Project Scaffolding & SVG Pipeline
- [ ] Create Next.js app with TypeScript + Tailwind + Framer Motion
- [ ] Build SVGO-based SVG normalizer (remove Figma attrs, currentColor, viewBox)
- [ ] Build path analyzer (count paths, estimate roles by bounding box heuristic)
- [ ] Build semantic path labeler with confidence scoring
- [ ] Build JSON db writer (libraries.json + per-icon metadata)
- [ ] Build ingestion CLI script
- [ ] Build ingestion API route (POST /api/ingest) for in-app wizard

### Phase 2 — Gallery & Discovery UI
- [ ] Library selector (header/sidebar)
- [ ] Category filter tabs
- [ ] Search (instant, client-side)
- [ ] Virtualized icon grid (react-window for 130+ icon categories)
- [ ] Icon card with hover preview trigger
- [ ] "Stop All" animations button in gallery header

### Phase 3 — Animation Editor
- [ ] Icon detail page routing
- [ ] Live preview pane (renders real SVG with Framer Motion applied)
- [ ] Path list panel (highlight path on hover)
- [ ] Animation type selector (Rotation, Translate, Scale, StrokeDraw, Opacity, Shake)
- [ ] Motion parameter sliders (duration, delay, easing, intensity) with min/max enforcement
- [ ] Trigger mode selector (Hover / Click / Loop)
- [ ] Component-level animation tab (spring bounce, shake, pulse)
- [ ] Lined ↔ Filled variant switcher with parity warning
- [ ] Save animation config to db/animations/

### Phase 4 — Code Export
- [ ] React + Framer Motion component code generator
- [ ] Reactive binding: code snippet always reflects current editor state
- [ ] Copy button with confirmation flash
- [ ] Size / color / stroke width customization panel

### Phase 5 — Ingestion Wizard UI
- [ ] Step-by-step wizard: select library → select folder → review labels → confirm
- [ ] Display ingestion progress (streaming via SSE or polling)
- [ ] Flag low-confidence icons for manual label review
- [ ] Manual path label editor
- [ ] Ingestion summary report (success / failed / skipped)
- [ ] Library collision detection + rename / merge / replace dialog

### Phase 6 — Polish & Resilience
- [ ] Malformed SVG error handling in ingestion
- [ ] SVG structural drift detection on re-import
- [ ] Empty state screens
- [ ] Dark mode support
- [ ] Responsive layout

---

## Key Data Schemas

### `db/libraries.json`
```json
[
  {
    "id": "livecons",
    "name": "Livecons",
    "variants": ["Lined", "Filled"],
    "categories": ["Brand", "Devices", "Ecommerce", "Finance", "Food", "Health", "Interface", "Music", "Real Estate", "Sport", "Travel", "Weather"],
    "iconCount": 1006,
    "createdAt": "2024-01-01T00:00:00Z"
  }
]
```

### `db/icons/{library}/{category}/{name}.json`
```json
{
  "id": "livecons/Interface/Home",
  "name": "Home",
  "category": "Interface",
  "library": "livecons",
  "variants": {
    "Lined": {
      "svgPath": "/icons/livecons/Lined/Interface/Home.svg",
      "pathCount": 2,
      "paths": [
        { "id": "path-0", "label": "roof", "confidence": 0.9, "d": "M14.78..." },
        { "id": "path-1", "label": "body", "confidence": 0.85, "d": "M21.25..." }
      ],
      "ingestionWarnings": []
    },
    "Filled": {
      "svgPath": "/icons/livecons/Filled/Interface/Home.svg",
      "pathCount": 1,
      "paths": [
        { "id": "path-0", "label": "body", "confidence": 0.95, "d": "M22 11.39..." }
      ],
      "ingestionWarnings": []
    }
  },
  "ingestedAt": "2024-01-01T00:00:00Z"
}
```

### `db/animations/{library}/{category}/{name}.json`
```json
{
  "iconId": "livecons/Interface/Home",
  "updatedAt": "2024-01-01T00:00:00Z",
  "variants": {
    "Lined": {
      "trigger": "hover",
      "componentAnimation": null,
      "pathAnimations": [
        {
          "pathId": "path-0",
          "type": "translateY",
          "duration": 0.3,
          "delay": 0,
          "easing": "easeInOut",
          "intensity": -4,
          "loop": false
        }
      ]
    },
    "Filled": {
      "trigger": "hover",
      "componentAnimation": { "type": "spring-bounce", "stiffness": 400, "damping": 15 },
      "pathAnimations": []
    }
  }
}
```

---

## Path Labeling Heuristic

For each SVG, paths are scored by:
1. **Area** (larger paths = structural body)
2. **Position** (topmost bounding box = accent/top; center = body)
3. **Path count context** (1 path = "body"; 2 paths = "body" + "accent"; 3+ = body/accent/detail-N)
4. **Stroke vs fill presence** (stroke-only = line; fill-only = filled-shape)

Confidence < 0.7 → flagged for manual review.

---

## Animation Presets by Category (seed data)

| Category | Suggested Preset |
|---|---|
| Interface | Hover → translateY(-2px) on body |
| Music | Loop → rotate on accent; scale pulse on body |
| Weather | Loop → translateY oscillate on accent paths |
| Finance | Hover → scale(1.1) on body |
| Ecommerce | Click → spring bounce on component wrapper |
| Health | Loop → scale pulse on body |
| Sport | Hover → rotate on accent |
| Travel | Hover → translateX on accent |

---

## Open Questions Resolved

| Question | Decision |
|---|---|
| Path labeling approach | Automated geometry heuristic + manual override UI |
| Animation portability across variants | Independent per variant; UI warns when only one has animation |
| Persistence model | Local JSON `db/` files, git-trackable |
| Code export target | React + Framer Motion (v1); extensible for Vue/CSS later |
| Multi-library UX | One active library at a time; switcher always labeled |
| SVG versioning | Structural change detection on re-import; prompt manual review |
| Animation scale | Custom per-icon for high-value icons; category presets for the rest |
