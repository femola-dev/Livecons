"use client";

import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Search, Play, Pause, Filter, Sparkles, X, Layers } from "@/components/ui/brand-icons";
import { IconMetadata, IconAnimationConfig, IconVariant } from "@/lib/types";
import { IconCard } from "./IconCard";
import { fetchLegacyAnimations } from "../legacy-animations";

export function FirstBuildGallery() {
  const [icons, setIcons] = useState<IconMetadata[]>([]);
  const [animations, setAnimations] = useState<Record<string, IconAnimationConfig>>({});
  const [loading, setLoading] = useState(true);

  // Filters
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [activeVariant, setActiveVariant] = useState<IconVariant>("Lined");
  const [searchQuery, setSearchQuery] = useState("");
  const [isGlobalStopped, setIsGlobalStopped] = useState(false);
  const [triggerFilter, setTriggerFilter] = useState<string>("all");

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

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Hero Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/[0.07]">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/[0.08] border border-cyan-500/20 text-cyan-400 text-xs font-medium mb-3.5 shadow-sm">
            <Sparkles className="h-3.5 w-3.5 stroke-[2]" />
            <span className="tabular-nums">541 Motion-Engineered Icons</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
            Livecons Discovery Gallery
          </h1>

          <p className="mt-2.5 text-sm sm:text-[15px] text-slate-400 leading-relaxed max-w-xl">
            Browse normalized SVG assets, author micro-choreography on individual paths, and export
            production-grade Framer Motion React components.
          </p>
        </div>

        {/* Global Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Lined vs Filled Segmented Control (Concentric radii: parent 16px, child 12px) */}
          <div className="flex p-1 rounded-2xl bg-slate-900/90 border border-white/[0.08] shadow-inner">
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => setActiveVariant("Lined")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors duration-150 ${
                activeVariant === "Lined"
                  ? "bg-gradient-to-r from-cyan-500 to-blue-500 text-slate-950 font-bold shadow-md shadow-cyan-500/25"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Lined Style
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => setActiveVariant("Filled")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors duration-150 ${
                activeVariant === "Filled"
                  ? "bg-gradient-to-r from-cyan-500 to-blue-500 text-slate-950 font-bold shadow-md shadow-cyan-500/25"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Filled Style
            </motion.button>
          </div>

          {/* Emergency "Stop All" Control (PRD 3.D) */}
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={() => setIsGlobalStopped(!isGlobalStopped)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors duration-150 min-h-[40px] ${
              isGlobalStopped
                ? "bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/20"
                : "bg-slate-900/80 border-white/[0.08] text-slate-300 hover:bg-slate-800/80 hover:text-white"
            }`}
            title="Emergency toggle to freeze/resume all preview animations"
          >
            {isGlobalStopped ? (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Resume All</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5 fill-current" />
                <span>Stop All</span>
              </>
            )}
          </motion.button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="mt-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Search Input with 40px height */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 stroke-[1.75]" />
          <input
            type="text"
            placeholder="Search icons by name or tag (e.g. Home, Rain, Play)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-9 py-2.5 text-xs rounded-xl bg-slate-900/70 border border-white/[0.08] text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/40 transition-colors duration-150"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white rounded-md transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Trigger Filter Pill Group */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-900/50 border border-white/[0.06]">
          <span className="text-[11px] text-slate-400/80 px-2 font-medium hidden sm:inline">
            Trigger:
          </span>
          {(["all", "hover", "click", "loop"] as const).map((trig) => (
            <motion.button
              key={trig}
              whileTap={{ scale: 0.96 }}
              onClick={() => setTriggerFilter(trig)}
              className={`px-3 py-1.5 text-xs rounded-lg capitalize font-medium transition-colors duration-150 ${
                triggerFilter === trig
                  ? "bg-cyan-500/15 text-cyan-300 font-semibold border border-cyan-500/30 shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {trig}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Category Filter Pills (Horizontal Scroll with Tabular Counts) */}
      <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {categoriesWithCounts.map(({ name, count }) => (
          <motion.button
            key={name}
            whileTap={{ scale: 0.96 }}
            onClick={() => setActiveCategory(name)}
            className={`whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-medium transition-colors duration-150 flex items-center gap-2 ${
              activeCategory === name
                ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 shadow-sm"
                : "bg-slate-900/50 text-slate-400 border border-white/[0.06] hover:text-slate-200 hover:bg-slate-800/50"
            }`}
          >
            <span>{name}</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-md font-mono tabular-nums ${
                activeCategory === name
                  ? "bg-cyan-500/25 text-cyan-200 font-semibold"
                  : "bg-white/[0.06] text-slate-400"
              }`}
            >
              {count}
            </span>
          </motion.button>
        ))}
      </div>

      {/* Results Header */}
      <div className="mt-5 flex items-center justify-between text-xs text-slate-400 px-0.5">
        <span>
          Showing <strong className="text-white tabular-nums">{filteredIcons.length}</strong> icons
          in <strong className="text-cyan-400">{activeCategory}</strong> ({activeVariant})
        </span>
        {isGlobalStopped && (
          <span className="text-amber-400 font-medium flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400 animate-ping" />
            Global animations paused
          </span>
        )}
      </div>

      {/* Grid of Icons */}
      {loading ? (
        <div className="mt-14 flex flex-col items-center justify-center py-20 text-slate-500">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-500 border-t-transparent mb-3" />
          <p className="text-xs font-medium text-slate-400">Loading Livecons index...</p>
        </div>
      ) : filteredIcons.length === 0 ? (
        <div className="mt-12 flex flex-col items-center justify-center py-20 rounded-2xl border border-dashed border-white/[0.08] text-slate-400">
          <Filter className="h-9 w-9 text-slate-600 mb-3 stroke-[1.5]" />
          <h3 className="text-base font-semibold text-white">No icons found</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm text-center">
            No icons match &quot;{searchQuery}&quot; in {activeCategory}. Try resetting your search.
          </p>
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              setActiveCategory("All");
              setSearchQuery("");
              setTriggerFilter("all");
            }}
            className="mt-4 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white transition-colors duration-150"
          >
            Reset Filters
          </motion.button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5 sm:gap-4">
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
