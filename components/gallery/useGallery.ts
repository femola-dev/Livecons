"use client";

import { useEffect, useMemo, useState } from "react";
import type { IconMetadata, IconVariant } from "@/lib/types";
import type { IconMotion } from "@/lib/motion/types";

export type TriggerFilter = "all" | "hover" | "click" | "loop";

/** Data + filter state shared by every gallery layout, so switching layouts keeps your place. */
export function useGallery() {
  const [icons, setIcons] = useState<IconMetadata[]>([]);
  const [motion, setMotion] = useState<Record<string, IconMotion>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const [category, setCategory] = useState("All");
  const [variant, setVariant] = useState<IconVariant>("Lined");
  const [query, setQuery] = useState("");
  const [trigger, setTrigger] = useState<TriggerFilter>("all");
  const [paused, setPaused] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/icons");
        if (!res.ok) throw new Error("The icon library could not be loaded.");
        const data = await res.json();
        if (!Array.isArray(data.icons)) throw new Error("The icon library could not be loaded.");
        if (!alive) return;
        setIcons(data.icons);
        const map: Record<string, IconMotion> = {};
        for (const i of data.icons as (IconMetadata & { motion?: IconMotion })[]) {
          if (i.motion) map[i.id] = i.motion;
        }
        setMotion(map);
      } catch (err) {
        if (alive) setError("We couldn’t load your library. Please try again.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [attempt]);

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
      if (q && !icon.name.toLowerCase().includes(q) && !icon.category.toLowerCase().includes(q) && !icon.tags?.some((tag) => tag.toLowerCase().includes(q))) return false;
      if (trigger !== "all") {
        const spec = motion[icon.id]?.[variant];
        if (!spec || spec.trigger !== trigger) return false;
      }
      return true;
    });
  }, [icons, motion, category, variant, query, trigger]);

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
    motion,
    loading,
    error,
    retry: () => setAttempt((n) => n + 1),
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
