/**
 * Every home-page UI Livecons has shipped, oldest first, followed by any proposed one.
 * Each historical entry is a frozen port of that commit's page + components, living under
 * components/layouts/history/<folder>. "current" renders the live components/workspace UI.
 */
export type UiVersion = {
  id: string;
  name: string;
  /** Commit date (YYYY-MM-DD). */
  date: string;
  commit: string;
  commitTitle: string;
  description: string;
  /** Several UIs shipped together in one commit share a group label. */
  group?: string;
  /** A suggested UI that has not shipped as the default. */
  proposed?: boolean;
};

export const UI_VERSIONS: UiVersion[] = [
  {
    id: "first-build",
    name: "First build",
    date: "2026-11-09",
    commit: "9f60d1c",
    commitTitle: "First build.",
    description: "Dark slate Discovery Gallery: cyan gradient header, hero, Lined/Filled toggle, trigger pills, category chips, six-column card grid.",
  },
  {
    id: "livecons-2",
    name: "Livecons 2.0",
    date: "2026-11-09",
    commit: "8617c9b",
    commitTitle: "Apply Livecons 2.0 design language with light and dark modes",
    description: "Token-based light/dark theme in Inter, tabbed site header with theme toggle, segmented controls, chips and refreshed cards.",
  },
  {
    id: "browse",
    name: "Browse",
    date: "2026-11-09",
    commit: "4600e7f",
    commitTitle: "Add five switchable gallery layouts",
    group: "Five layouts",
    description: "Discover: hero, chips and a roomy grid.",
  },
  {
    id: "library",
    name: "Library",
    date: "2026-11-09",
    commit: "4600e7f",
    commitTitle: "Add five switchable gallery layouts",
    group: "Five layouts",
    description: "Navigate: category sidebar and a dense grid.",
  },
  {
    id: "inspector",
    name: "Inspector",
    date: "2026-11-09",
    commit: "4600e7f",
    commitTitle: "Add five switchable gallery layouts",
    group: "Five layouts",
    description: "Compare: grid with a live detail panel.",
  },
  {
    id: "focus",
    name: "Focus",
    date: "2026-11-09",
    commit: "4600e7f",
    commitTitle: "Add five switchable gallery layouts",
    group: "Five layouts",
    description: "Review: one icon at a time, J/K to step.",
  },
  {
    id: "spotlight",
    name: "Spotlight",
    date: "2026-11-09",
    commit: "4600e7f",
    commitTitle: "Add five switchable gallery layouts",
    group: "Five layouts",
    description: "Find: search first, keyboard driven.",
  },
  {
    id: "modular-workspace",
    name: "Workspace (modular)",
    date: "2026-11-10",
    commit: "2a083cf",
    commitTitle: "Exploration on type and layout in progress",
    group: "Modular explorations",
    description: "Library, results and an app panel docked side by side; first Strichpunkt Sans layouts.",
  },
  {
    id: "canvas",
    name: "Canvas",
    date: "2026-11-10",
    commit: "2a083cf",
    commitTitle: "Exploration on type and layout in progress",
    group: "Modular explorations",
    description: "Floating layers on a canvas with a tool pill and inspector.",
  },
  {
    id: "customize",
    name: "Customize",
    date: "2026-11-10",
    commit: "2a083cf",
    commitTitle: "Exploration on type and layout in progress",
    group: "Modular explorations",
    description: "Restyle the whole grid from a theme sheet.",
  },
  {
    id: "guided",
    name: "Guided",
    date: "2026-11-10",
    commit: "2a083cf",
    commitTitle: "Exploration on type and layout in progress",
    group: "Modular explorations",
    description: "Three questions narrow the library.",
  },
  {
    id: "board",
    name: "Board",
    date: "2026-11-10",
    commit: "2a083cf",
    commitTitle: "Exploration on type and layout in progress",
    group: "Modular explorations",
    description: "Widget board; show or hide each module.",
  },
  {
    id: "workspace-v1",
    name: "Icon workspace",
    date: "2026-11-12",
    commit: "142873d",
    commitTitle: "Hand-author motion for every icon in the pack",
    description: "“Small icons. Big personality.” intro, category rail, tile grid and an always-on Appearance / Motion / Code inspector.",
  },
  {
    id: "current",
    name: "Floating workspace",
    date: "2026-11-13",
    commit: "c410874",
    commitTitle: "Layout Update",
    description: "Current default: header merged into the canvas, rounded floating surfaces, inspector slides in when you pick an icon.",
  },
  {
    id: "one-page",
    name: "One-page studio",
    date: "2026-11-14",
    commit: "proposal",
    commitTitle: "Propose a one-page studio with rubber-band layout physics",
    proposed: true,
    description: "Suggested next step: Library, Studio, Review and Import as modules of one workspace on the same floating surfaces, with rubber-band layout physics and micro-interactions.",
  },
];

export const CURRENT_UI = "current";

export const isUiVersion = (id: unknown): id is string => UI_VERSIONS.some((v) => v.id === id);
