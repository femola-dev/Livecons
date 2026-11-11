"use client";

import React, { useEffect, useRef } from "react";
import { useGallery } from "@/components/gallery/useGallery";
import { LayoutSwitcher, useLayout } from "@/components/gallery/LayoutSwitcher";
import {
  BrowseLayout,
  FocusLayout,
  InspectorLayout,
  LibraryLayout,
  SpotlightLayout,
} from "@/components/gallery/layouts";
import {
  BoardLayout,
  CanvasLayout,
  CustomizeLayout,
  GuidedLayout,
  WorkspaceLayout,
} from "@/components/gallery/modular-layouts";

const VIEWS = {
  browse: BrowseLayout,
  library: LibraryLayout,
  inspector: InspectorLayout,
  focus: FocusLayout,
  spotlight: SpotlightLayout,
  workspace: WorkspaceLayout,
  canvas: CanvasLayout,
  customize: CustomizeLayout,
  guided: GuidedLayout,
  board: BoardLayout,
};

export default function GalleryPage() {
  const g = useGallery();
  const { layout, setLayout } = useLayout();
  const searchRef = useRef<HTMLInputElement>(null);

  // ⌘K / Ctrl+K or "/" focuses search in every layout.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.closest("input, textarea, select, [contenteditable]");
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !typing)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const View = VIEWS[layout];
  return (
    <>
      <View g={g} searchRef={searchRef} />
      <LayoutSwitcher value={layout} onChange={setLayout} />
    </>
  );
}
