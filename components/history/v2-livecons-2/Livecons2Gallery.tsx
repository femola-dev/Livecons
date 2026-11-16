"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { Play, Pause, SearchX } from "@/components/ui/brand-icons";
import { IconMetadata, IconAnimationConfig, IconVariant } from "@/lib/types";
import { IconCard } from "./IconCard";
import { fetchLegacyAnimations } from "../legacy-animations";
import { Button } from "@/components/ui/Button";
import { Chip, Segmented } from "@/components/ui/Controls";
import { EmptyState, Eyebrow, SearchField } from "@/components/ui/Display";

export function Livecons2Gallery() {
  const [icons, setIcons] = useState<IconMetadata[]>([]);
  const [animations, setAnimations] = useState<Record<string, IconAnimationConfig>>({});
  const [loading, setLoading] = useState(true);

  // Filters
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [activeVariant, setActiveVariant] = useState<IconVariant>("Lined");
  const [searchQuery, setSearchQuery] = useState("");
  const [isGlobalStopped, setIsGlobalStopped] = useState(false);
  const [triggerFilter, setTriggerFilter] = useState<"all" | "hover" | "click" | "loop">("all");
  const searchRef = useRef<HTMLInputElement>(null);

  // ⌘K / Ctrl+K or "/" focuses search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.closest("input, textarea, select, [role=combobox], [role=listbox], [contenteditable]");
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !typing)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    async function loadData() {
      try {
        // History port: legacy animation configs now come from /api/animations.
        const [res, legacy] = await Promise.all([fetch("/api/icons"), fetchLegacyAnimations()]);
        const data = await res.json();
        if (data.icons) {
          setIcons(data.icons);
          const animMap: Record<string, IconAnimationConfig> = {};
          data.icons.forEach((i: any) => {
            const animation = i.animation ?? legacy[i.id];
            if (animation) animMap[i.id] = animation;
          });
          setAnimations(animMap);
        }
      } catch (err) {
        console.error("Failed to load icons:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Compute category list with counts
  const categoriesWithCounts = useMemo(() => {
    const counts: Record<string, number> = { All: icons.length };
    icons.forEach((icon) => {
      counts[icon.category] = (counts[icon.category] || 0) + 1;
    });
    const sorted = Object.keys(counts)
      .filter((c) => c !== "All")
      .sort();
    return ["All", ...sorted].map((cat) => ({
      name: cat,
      count: counts[cat],
    }));
  }, [icons]);

  // Filter icons
  const filteredIcons = useMemo(() => {
    return icons.filter((icon) => {
      // Must have the selected variant
      if (!icon.variants[activeVariant]) return false;

      // Category filter
      if (activeCategory !== "All" && icon.category !== activeCategory) {
        return false;
      }

      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = icon.name.toLowerCase().includes(q);
        const matchCategory = icon.category.toLowerCase().includes(q);
        if (!matchName && !matchCategory) return false;
      }

      // Trigger filter
      if (triggerFilter !== "all") {
        const anim = animations[icon.id]?.variants[activeVariant];
        if (anim && anim.trigger !== triggerFilter) return false;
      }

      return true;
    });
  }, [icons, activeCategory, activeVariant, searchQuery, triggerFilter, animations]);

  const resetFilters = () => {
    setActiveCategory("All");
    setSearchQuery("");
    setTriggerFilter("all");
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-20 pt-10 sm:px-6 lg:px-8 lg:pt-14">
      {/* Hero */}
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <Eyebrow value={loading ? "…" : icons.length.toLocaleString()}>motion-ready icons</Eyebrow>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">Discovery Gallery</h1>
          <p className="mt-3 max-w-xl text-base text-fg-muted">
            Hover any icon to preview its motion. Open one to choreograph individual paths and export a React
            component.
          </p>
        </div>
        <Segmented
          label="Icon style"
          value={activeVariant}
          onChange={setActiveVariant}
          options={[
            { value: "Lined", label: "Lined" },
            { value: "Filled", label: "Filled" },
          ]}
          className="w-[200px]"
        />
      </div>

      {/* Toolbar */}
      <div className="mt-8 flex flex-col gap-3 md:flex-row md:items-center">
        <SearchField
          ref={searchRef}
          wrapperClassName="flex-1"
          placeholder={loading ? "Search icons" : `Search ${icons.length.toLocaleString()} icons`}
          aria-label="Search icons"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onClear={() => setSearchQuery("")}
          shortcut="⌘K"
        />
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-fg-muted">Trigger</span>
          <Segmented
            size="sm"
            label="Filter by trigger"
            value={triggerFilter}
            onChange={setTriggerFilter}
            options={(["all", "hover", "click", "loop"] as const).map((t) => ({ value: t, label: t }))}
          />
        </div>
      </div>

      {/* Categories */}
      <div className="-mx-1 mt-4 flex items-center gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Category">
        {categoriesWithCounts.map(({ name, count }) => (
          <Chip
            key={name}
            selected={activeCategory === name}
            onClick={() => setActiveCategory(name)}
            title={`${count} icons`}
          >
            {name}
          </Chip>
        ))}
      </div>

      {/* Results line */}
      <div className="mt-6 flex items-center justify-between">
        <p className="text-sm text-fg-muted" aria-live="polite">
          <span className="font-mono tabular-nums text-fg">{filteredIcons.length.toLocaleString()}</span> icons
          {activeCategory !== "All" && <> in {activeCategory}</>} · {activeVariant}
        </p>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsGlobalStopped(!isGlobalStopped)}
          aria-pressed={isGlobalStopped}
        >
          {isGlobalStopped ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          {isGlobalStopped ? "Resume previews" : "Pause previews"}
        </Button>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
          {Array.from({ length: 14 }).map((_, i) => (
            <div key={i} className="aspect-square animate-pulse rounded-tile bg-tile" />
          ))}
        </div>
      ) : filteredIcons.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={<SearchX className="h-5 w-5" />}
            title={searchQuery ? `No icons match “${searchQuery}”` : "No icons here yet"}
            action={
              <Button variant="secondary" onClick={resetFilters}>
                Clear filters
              </Button>
            }
          >
            Try another word, switch between Lined and Filled, or clear the filters.
          </EmptyState>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
          {filteredIcons.map((icon) => (
            <IconCard
              key={icon.id}
              icon={icon}
              animation={animations[icon.id]}
              activeVariant={activeVariant}
              isGlobalStopped={isGlobalStopped}
            />
          ))}
        </div>
      )}
    </div>
  );
}
