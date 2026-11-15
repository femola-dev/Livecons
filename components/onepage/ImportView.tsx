"use client";

import { useEffect, useState } from "react";
import type { Gallery } from "@/components/gallery/useGallery";
import { ImportPack } from "@/components/import/ImportPack";
import type { ImportResult } from "@/lib/import/types";
import { ScrollArea } from "./micro";
import type { OnePage } from "./useOnePage";

/** Page 15's Import tab. Completion stays inside the same Library / Review workspace. */
export function ImportView({ s, g }: { s: OnePage; g: Gallery }) {
  const [destination, setDestination] = useState<{ result: ImportResult; view: "library" | "review" } | null>(null);

  useEffect(() => {
    if (!destination || g.loading || !g.libraries.some((pack) => pack.id === destination.result.library.id)) return;
    s.clearFilters();
    g.setLibrary(destination.result.library.id);
    g.setVariant(destination.result.style);
    s.setActiveId(null);
    s.setStatus(destination.view === "review" ? "auto" : "all");
    s.setView(destination.view);
    setDestination(null);
  }, [destination, g, s]);

  return <ScrollArea className="h-full min-h-0" contentClassName="min-h-full">
    <ImportPack embedded onImported={(result) => { s.refreshLibrary(); s.toast(`${result.library.name} imported`); }}
      onExplore={(result) => setDestination({ result, view: "library" })}
      onReview={(result) => setDestination({ result, view: "review" })} />
  </ScrollArea>;
}
