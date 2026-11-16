"use client";

import type { CSSProperties } from "react";
import type { Gallery } from "@/components/gallery/useGallery";
import { useSearchShortcut } from "./useSearchShortcut";
// 9f60d1c / d2c196d — First build
import { FirstBuildHeader } from "./v1-first-build/Header";
import { FirstBuildGallery } from "./v1-first-build/FirstBuildGallery";
// 8617c9b — Livecons 2.0 (its SiteHeader also served 4600e7f and 2a083cf)
import { SiteHeader as Livecons2Header } from "./v2-livecons-2/SiteHeader";
import { Livecons2Gallery } from "./v2-livecons-2/Livecons2Gallery";
// 4600e7f — five switchable layouts
import { useLegacyGallery } from "./v3-five-layouts/useGallery";
import { BrowseLayout, FocusLayout, InspectorLayout, LibraryLayout, SpotlightLayout } from "./v3-five-layouts/layouts";
// 2a083cf — modular explorations
import { BoardLayout, CanvasLayout, CustomizeLayout, GuidedLayout, WorkspaceLayout } from "./v4-modular-layouts/modular-layouts";
// 142873d — first icon workspace
import { SiteHeader as WorkspaceV1Header } from "./v5-workspace/SiteHeader";
import { IconWorkspace as WorkspaceV1 } from "./v5-workspace/IconWorkspace";
// c6ae936 — one-page studio, the default (brings its own top bar)
import { OnePageApp } from "@/components/onepage/OnePageApp";

const FIVE_LAYOUTS = {
  browse: BrowseLayout,
  library: LibraryLayout,
  inspector: InspectorLayout,
  focus: FocusLayout,
  spotlight: SpotlightLayout,
};

const MODULAR_LAYOUTS = {
  "modular-workspace": WorkspaceLayout,
  canvas: CanvasLayout,
  customize: CustomizeLayout,
  guided: GuidedLayout,
  board: BoardLayout,
};

/** 8617c9b and 4600e7f were set in Inter; Strichpunkt Sans arrived with 2a083cf. */
const INTER: CSSProperties = { ["--font-sans" as string]: "var(--font-inter)" };

function FiveLayouts({ id, g }: { id: keyof typeof FIVE_LAYOUTS; g: Gallery }) {
  const legacy = useLegacyGallery(g);
  const searchRef = useSearchShortcut();
  const View = FIVE_LAYOUTS[id];
  return <View g={legacy} searchRef={searchRef} />;
}

function ModularLayouts({ id, g }: { id: keyof typeof MODULAR_LAYOUTS; g: Gallery }) {
  const searchRef = useSearchShortcut();
  const View = MODULAR_LAYOUTS[id];
  return <View g={g} searchRef={searchRef} />;
}

/** Renders one home-page UI that brings its own header, by registry id. */
export function HistoricalUi({ id, g }: { id: string; g: Gallery }) {
  if (id === "one-page") {
    return (
      <div className="bg-app font-sans text-fg" data-ui-version={id}>
        <OnePageApp g={g} />
      </div>
    );
  }
  if (id === "first-build") {
    return (
      <div className="ui-first-build min-h-screen selection:bg-cyan-500/30 selection:text-cyan-200" data-ui-version={id}>
        <FirstBuildHeader />
        <div>
          <FirstBuildGallery />
        </div>
      </div>
    );
  }
  if (id === "livecons-2") {
    return (
      <div className="min-h-screen bg-app font-sans text-fg" style={INTER} data-ui-version={id}>
        <Livecons2Header />
        <div>
          <Livecons2Gallery />
        </div>
      </div>
    );
  }
  if (id in FIVE_LAYOUTS) {
    return (
      <div className="min-h-screen bg-app font-sans text-fg" style={INTER} data-ui-version={id}>
        <Livecons2Header />
        <div>
          <FiveLayouts id={id as keyof typeof FIVE_LAYOUTS} g={g} />
        </div>
      </div>
    );
  }
  if (id in MODULAR_LAYOUTS) {
    return (
      <div className="min-h-screen bg-app font-sans text-fg" data-ui-version={id}>
        <Livecons2Header />
        <div>
          <ModularLayouts id={id as keyof typeof MODULAR_LAYOUTS} g={g} />
        </div>
      </div>
    );
  }
  if (id === "workspace-v1") {
    return (
      <div className="min-h-screen bg-app font-sans text-fg" data-ui-version={id}>
        <WorkspaceV1Header />
        <div>
          <WorkspaceV1 g={g} />
        </div>
      </div>
    );
  }
  return null;
}
