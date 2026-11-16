"use client";

import { useEffect, useState } from "react";
import type { IconAnimationConfig } from "@/lib/types";
import { detailUrl, type Gallery as SharedGallery, type TriggerFilter } from "@/components/gallery/useGallery";
import { fetchLegacyAnimations } from "../legacy-animations";

export { detailUrl };
export type { TriggerFilter };

/** History port of the 4600e7f useGallery, layered on shared gallery state plus legacy animation configs. */
export function useLegacyGallery(shared: SharedGallery) {
  const [animations, setAnimations] = useState<Record<string, IconAnimationConfig>>({});
  const [animationsLoading, setAnimationsLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    fetchLegacyAnimations().then((map) => {
      if (!alive) return;
      setAnimations(map);
      setAnimationsLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  return { ...shared, animations, loading: shared.loading || animationsLoading };
}

export type Gallery = ReturnType<typeof useLegacyGallery>;
