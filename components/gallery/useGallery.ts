"use client";

import { useEffect, useMemo, useState } from "react";
import type { IconAnimationConfig, IconMetadata, IconVariant } from "@/lib/types";

export type TriggerFilter = "all" | "hover" | "click" | "loop";

/** Data + filter state shared by every gallery layout, so switching layouts keeps your place. */
export function useGallery() {
  const [icons, setIcons] = useState<IconMetadata[]>([]);
  const [animations, setAnimations] = useState<Record<string, IconAnimationConfig>>({});
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState("All");
  const [variant, setVariant] = useState<IconVariant>("Lined");
  const [query, setQuery] = useState("");
  const [trigger, setTrigger] = useState<TriggerFilter>("all");
  const [paused, setPaused] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/icons");
        const data = await res.json();
        if (!alive || !data.icons) return;
        setIcons(data.icons);
        const map: Record<string, IconAnimationConfig> = {};
        for (const i of data.icons as (IconMetadata & { animation?: IconAnimationConfig })[]) {
          if (i.animation) map[i.id] = i.animation;
        }
        setAnimations(map);
      } catch (err) {
        console.error("Failed to load icons:", err);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const categories = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const i of icons) if (i.variants[variant]) counts[i.category] = (counts[i.category] || 0) + 1;
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    return [
      { name: "All", count: total },
      ...Object.keys(counts)
        .sort()
        .map((name) => ({ name, count: counts[name] })),
    ];
  }, [icons, variant]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return icons.filter((icon) => {
      if (!icon.variants[variant]) return false;
      if (category !== "All" && icon.category !== category) return false;
      if (q && !icon.name.toLowerCase().includes(q) && !icon.category.toLowerCase().includes(q)) return false;
      if (trigger !== "all") {
        const anim = animations[icon.id]?.variants[variant];
        if (anim && anim.trigger !== trigger) return false;
      }
      return true;
    });
  }, [icons, animations, category, variant, query, trigger]);

  const selected = useMemo(
    () => filtered.find((i) => i.id === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId]
  );

  const step = (dir: 1 | -1) => {
    if (!filtered.length) return;
    const idx = selected ? filtered.findIndex((i) => i.id === selected.id) : -1;
    setSelectedId(filtered[(idx + dir + filtered.length) % filtered.length].id);
  };

  const reset = () => {
    setCategory("All");
    setQuery("");
    setTrigger("all");
  };

  return {
    icons,
    animations,
    loading,
    category,
    setCategory,
    variant,
    setVariant,
    query,
    setQuery,
    trigger,
    setTrigger,
    paused,
    setPaused,
    categories,
    filtered,
    selected,
    setSelectedId,
    step,
    reset,
  };
}

export type Gallery = ReturnType<typeof useGallery>;

export const detailUrl = (icon: IconMetadata) =>
  `/icon/${icon.library}/${encodeURIComponent(icon.category)}/${encodeURIComponent(icon.name)}`;
