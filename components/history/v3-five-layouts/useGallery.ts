"use client";

import { useEffect, useState } from "react";
import type { IconAnimationConfig } from "@/lib/types";
import { detailUrl, type Gallery as SharedGallery, type TriggerFilter } from "@/components/gallery/useGallery";
import { fetchLegacyAnimations } from "../legacy-animations";

export { detailUrl };
export type { TriggerFilter };

/**
 * History port of components/gallery/useGallery.ts at 4600e7f.
 *
 * The original hook fetched /api/icons itself and read a legacy `animation` config off each icon.
 * Here it rides on the app's shared gallery state (icons, filters, selection), so switching UIs keeps
 * your place, and adds the legacy configs these layouts animate with, from /api/animations.
 */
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
