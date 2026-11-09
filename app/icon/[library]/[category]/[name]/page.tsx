"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  RotateCw,
  Copy,
  Check,
  Save,
  AlertTriangle,
  Sliders,
  Layers,
  Code2,
  Sparkles,
  Download,
} from "lucide-react";
import {
  IconMetadata,
  IconAnimationConfig,
  IconVariant,
  SemanticPath,
  PathAnimation,
  VariantAnimation,
  MotionType,
} from "@/lib/types";
import { AnimatedIcon } from "@/components/AnimatedIcon";
import { generateReactFramerComponent } from "@/lib/codegen";

interface PageProps {
  params: {
    library: string;
    category: string;
    name: string;
  };
}

export default function IconEditorPage({ params }: PageProps) {
  const library = params.library;
  const category = decodeURIComponent(params.category);
  const name = decodeURIComponent(params.name);

  const [icon, setIcon] = useState<IconMetadata | null>(null);
  const [animationConfig, setAnimationConfig] = useState<IconAnimationConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Active editor states
  const [activeVariant, setActiveVariant] = useState<IconVariant>("Lined");
  const [activeTab, setActiveTab] = useState<"paths" | "component" | "export">("paths");
  const [selectedPathId, setSelectedPathId] = useState<string | null>(null);
  const [highlightedPathId, setHighlightedPathId] = useState<string | null>(null);

  // Live preview customization controls
  const [previewSize, setPreviewSize] = useState(80);
  const [previewColor, setPreviewColor] = useState("#ffffff");
  const [previewStrokeWidth, setPreviewStrokeWidth] = useState<number | undefined>(undefined);
  const [previewBg, setPreviewBg] = useState<"dark-grid" | "light-grid" | "pure-dark" | "pure-light">(
    "dark-grid"
  );
  const [previewTrigger, setPreviewTrigger] = useState<"hover" | "click" | "loop">("hover");
  const [replayKey, setReplayKey] = useState(0);
  const [codeCopied, setCodeCopied] = useState(false);
  const [codeSyntax, setCodeSyntax] = useState<"motion" | "framer-motion">("motion");

  // Load Icon data
  useEffect(() => {
    async function fetchIcon() {
      try {
        const res = await fetch(
          `/api/icon/${library}/${encodeURIComponent(category)}/${encodeURIComponent(name)}`
        );
        const data = await res.json();
        if (data.icon) {
          setIcon(data.icon);
          if (!data.icon.variants.Lined && data.icon.variants.Filled) {
            setActiveVariant("Filled");
          }
        }
        if (data.animation) {
          setAnimationConfig(data.animation);
        }
      } catch (err) {
        console.error("Failed to load icon:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchIcon();
  }, [library, category, name]);

  const currentVariantData = icon?.variants[activeVariant];
  const currentVariantAnim: VariantAnimation = useMemo(() => {
    return (
      animationConfig?.variants[activeVariant] || {
        trigger: "hover",
        componentAnimation: { type: "none" },
        pathAnimations: [],
      }
    );
  }, [animationConfig, activeVariant]);

  // Set default selected path when variant changes
  useEffect(() => {
    if (currentVariantData && currentVariantData.paths.length > 0) {
      setSelectedPathId(currentVariantData.paths[0].id);
    }
  }, [currentVariantData, activeVariant]);

  // Sync preview trigger with animation trigger
  useEffect(() => {
    if (currentVariantAnim.trigger && currentVariantAnim.trigger !== "always") {
      setPreviewTrigger(currentVariantAnim.trigger as any);
    }
  }, [currentVariantAnim.trigger]);

  // Helper to update current variant animation
  const updateVariantAnimation = (updater: (prev: VariantAnimation) => VariantAnimation) => {
    setAnimationConfig((prev) => {
      if (!prev) return prev;
      const updated = updater(currentVariantAnim);
      return {
        ...prev,
        variants: {
          ...prev.variants,
          [activeVariant]: updated,
        },
      };
    });
  };

  // Update a single path animation
  const updatePathAnimation = (pathId: string, updates: Partial<PathAnimation>) => {
    updateVariantAnimation((prev) => {
      const existing = prev.pathAnimations.find((a) => a.pathId === pathId);
      let newAnims: PathAnimation[];

      if (existing) {
        newAnims = prev.pathAnimations.map((a) => (a.pathId === pathId ? { ...a, ...updates } : a));
      } else {
        const newAnim: PathAnimation = {
          id: `anim-${pathId}`,
          pathId,
          type: "translateY",
          duration: 0.3,
          delay: 0,
          ease: "easeInOut",
          repeat: 0,
          intensity: -4,
          ...updates,
        };
        newAnims = [...prev.pathAnimations, newAnim];
      }

      return {
        ...prev,
        pathAnimations: newAnims,
      };
    });
  };

  // Remove a path animation
  const removePathAnimation = (pathId: string) => {
    updateVariantAnimation((prev) => ({
      ...prev,
      pathAnimations: prev.pathAnimations.filter((a) => a.pathId !== pathId),
    }));
  };

  // Update path label
  const handleUpdatePathLabel = (pathId: string, newLabel: string) => {
    if (!icon || !currentVariantData) return;
    const updatedPaths = currentVariantData.paths.map((p) =>
      p.id === pathId ? { ...p, label: newLabel } : p
    );
    setIcon({
      ...icon,
      variants: {
        ...icon.variants,
        [activeVariant]: {
          ...currentVariantData,
          paths: updatedPaths,
        },
      },
    });
  };

  // Save changes to backend
  const handleSaveChanges = async () => {
    if (!icon || !animationConfig) return;
    setSaving(true);
    try {
      await fetch(
        `/api/icon/${library}/${encodeURIComponent(category)}/${encodeURIComponent(name)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            animation: animationConfig,
            variant: activeVariant,
            updatedPaths: currentVariantData?.paths,
          }),
        }
      );
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    } catch (err) {
      console.error("Save error:", err);
    } finally {
      setSaving(false);
    }
  };

  // Generated React code
  const generatedCode = useMemo(() => {
    if (!icon || !currentVariantData) return "";
    return generateReactFramerComponent(icon, activeVariant, currentVariantAnim, {
      size: previewSize,
      color: previewColor,
      strokeWidth: previewStrokeWidth,
      syntax: codeSyntax,
    });
  }, [icon, activeVariant, currentVariantAnim, previewSize, previewColor, previewStrokeWidth, codeSyntax, currentVariantData]);

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-500 border-t-transparent" />
      </div>
    );
  }

  if (!icon) {
    return (
      <div className="mx-auto max-w-4xl py-16 text-center">
        <h2 className="text-xl font-bold text-white">Icon not found</h2>
        <Link href="/" className="mt-4 inline-block text-cyan-400 hover:underline text-sm font-medium">
          Return to Gallery
        </Link>
      </div>
    );
  }

  const linedPathsCount = icon.variants.Lined?.pathCount ?? 0;
  const filledPathsCount = icon.variants.Filled?.pathCount ?? 0;
  const hasParity = linedPathsCount === filledPathsCount;

  const currentSelectedAnim = currentVariantAnim.pathAnimations.find(
    (a) => a.pathId === selectedPathId
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div className="flex items-center gap-3.5">
          <Link
            href="/"
            className="flex items-center justify-center h-10 w-10 rounded-2xl bg-slate-900 border border-white/[0.08] hover:bg-slate-800 text-slate-400 hover:text-white transition-colors duration-150 interactive-press"
            aria-label="Back to Gallery"
          >
            <ArrowLeft className="h-4 w-4 stroke-[2]" />
          </Link>
          <div>
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <span className="capitalize">{icon.library}</span>
              <span>/</span>
              <span>{icon.category}</span>
              <span>/</span>
              <span className="text-white font-medium">{icon.name}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-0.5">
              {icon.name} Motion Studio
            </h1>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-3">
          {/* Copy Component Button with contextual icon animation */}
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              navigator.clipboard.writeText(generatedCode);
              setCodeCopied(true);
              setTimeout(() => setCodeCopied(false), 2000);
            }}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/90 border border-white/[0.08] hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors duration-150 min-h-[40px]"
          >
            <AnimatePresence mode="wait" initial={false}>
              {codeCopied ? (
                <motion.div
                  key="check"
                  initial={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
                  transition={{ type: "spring", duration: 0.3, bounce: 0 }}
                >
                  <Check className="h-4 w-4 text-emerald-400 stroke-[2.2]" />
                </motion.div>
              ) : (
                <motion.div
                  key="copy"
                  initial={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
                  transition={{ type: "spring", duration: 0.3, bounce: 0 }}
                >
                  <Copy className="h-4 w-4 text-slate-400 stroke-[1.75]" />
                </motion.div>
              )}
            </AnimatePresence>
            <span>{codeCopied ? "Copied Component" : "Copy Component"}</span>
          </motion.button>

          {/* Save Changes Button with tactile scale and contextual animation */}
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={handleSaveChanges}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/25 transition-all duration-150 disabled:opacity-50 min-h-[40px]"
          >
            <AnimatePresence mode="wait" initial={false}>
              {saving ? (
                <motion.div
                  key="saving"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="h-4 w-4 animate-spin rounded-full border-2 border-slate-950 border-t-transparent"
                />
              ) : saveSuccess ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
                  transition={{ type: "spring", duration: 0.3, bounce: 0 }}
                >
                  <Check className="h-4 w-4 stroke-[2.5]" />
                </motion.div>
              ) : (
                <motion.div
                  key="save"
                  initial={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
                  transition={{ type: "spring", duration: 0.3, bounce: 0 }}
                >
                  <Save className="h-4 w-4 stroke-[2]" />
                </motion.div>
              )}
            </AnimatePresence>
            <span>{saveSuccess ? "Changes Saved!" : "Save Changes"}</span>
          </motion.button>
        </div>
      </div>

      {/* Style Parity Warning Alert */}
      {!hasParity && icon.variants.Lined && icon.variants.Filled && (
        <div className="mt-4 p-3.5 rounded-2xl bg-amber-500/[0.08] border border-amber-500/25 text-amber-300 text-xs flex items-start gap-3 leading-relaxed shadow-sm">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5 stroke-[2]" />
          <div>
            <strong className="font-semibold text-amber-200">Style Parity Notice:</strong> Lined
            variant has <span className="tabular-nums font-mono">{linedPathsCount}</span> paths while
            Filled has <span className="tabular-nums font-mono">{filledPathsCount}</span> paths. Motion
            is isolated per variant to preserve geometric intent.
          </div>
        </div>
      )}

      {/* Studio Grid */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Live Canvas Stage (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="rounded-3xl surface-panel p-5">
            {/* Canvas Header */}
            <div className="flex items-center justify-between pb-3.5 mb-3.5 border-b border-white/[0.08] text-xs">
              <span className="font-semibold text-slate-200 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-cyan-400 stroke-[2]" />
                Interactive Canvas
              </span>

              {/* Lined / Filled Selector */}
              <div className="flex p-0.5 rounded-xl bg-slate-950/80 border border-white/[0.08]">
                {(["Lined", "Filled"] as const).map((v) => (
                  <motion.button
                    key={v}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setActiveVariant(v)}
                    disabled={!icon.variants[v]}
                    className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors duration-150 ${
                      activeVariant === v
                        ? "bg-cyan-500 text-slate-950 font-bold shadow-sm"
                        : "text-slate-400 hover:text-white disabled:opacity-30"
                    }`}
                  >
                    {v}
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Visual Canvas Stage (concentric 16px radius inside 24px panel) */}
            <div
              className={`relative flex items-center justify-center min-h-[320px] rounded-2xl transition-colors duration-200 ${
                previewBg === "dark-grid"
                  ? "canvas-grid-dark"
                  : previewBg === "light-grid"
                  ? "canvas-grid-light text-slate-900"
                  : previewBg === "pure-dark"
                  ? "bg-black border border-white/[0.08]"
                  : "bg-white text-slate-900 border border-slate-300"
              }`}
            >
              {currentVariantData ? (
                <div key={replayKey} className="transition-transform duration-150">
                  <AnimatedIcon
                    paths={currentVariantData.paths}
                    viewBox={currentVariantData.viewBox}
                    animation={currentVariantAnim}
                    size={previewSize}
                    color={
                      previewBg.includes("light") && previewColor === "#ffffff"
                        ? "#0f172a"
                        : previewColor
                    }
                    strokeWidth={previewStrokeWidth}
                    highlightPathId={highlightedPathId}
                    triggerOverride={previewTrigger}
                  />
                </div>
              ) : (
                <span className="text-xs text-slate-500">No {activeVariant} data</span>
              )}

              {/* Replay Button */}
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={() => setReplayKey((k) => k + 1)}
                title="Replay animation sequence"
                className="absolute bottom-3 right-3 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-white/[0.1] backdrop-blur-md transition-colors duration-150 text-xs font-medium shadow-md"
              >
                <RotateCw className="h-3.5 w-3.5 stroke-[1.75]" />
                <span>Replay</span>
              </motion.button>
            </div>

            {/* Trigger Mode Segmented Bar */}
            <div className="mt-4 pt-3.5 border-t border-white/[0.08]">
              <div className="flex items-center justify-between text-xs mb-2.5">
                <span className="text-slate-400 font-medium">Trigger Mode:</span>
                <span className="text-[11px] font-mono font-semibold text-cyan-400 uppercase tracking-wider">
                  {previewTrigger}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(["hover", "click", "loop"] as const).map((trig) => (
                  <motion.button
                    key={trig}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      setPreviewTrigger(trig);
                      updateVariantAnimation((prev) => ({ ...prev, trigger: trig }));
                    }}
                    className={`py-2 rounded-xl text-xs font-semibold capitalize border transition-colors duration-150 ${
                      previewTrigger === trig
                        ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-300 shadow-sm"
                        : "bg-slate-950/60 border-white/[0.06] text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {trig}
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Canvas Customization Sliders */}
            <div className="mt-4 space-y-3 pt-3.5 border-t border-white/[0.08] text-xs">
              {/* Size Slider */}
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-400 font-medium">Render Size:</span>
                <input
                  type="range"
                  min={24}
                  max={128}
                  value={previewSize}
                  onChange={(e) => setPreviewSize(Number(e.target.value))}
                  className="flex-1 accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
                <span className="font-mono tabular-nums text-slate-200 w-10 text-right font-medium">
                  {previewSize}px
                </span>
              </div>

              {/* Stroke Width Slider (Lined variant only) */}
              {activeVariant === "Lined" && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-400 font-medium">Optical Stroke:</span>
                  <input
                    type="range"
                    min={0.5}
                    max={3.5}
                    step={0.25}
                    value={previewStrokeWidth ?? 1.5}
                    onChange={(e) => setPreviewStrokeWidth(Number(e.target.value))}
                    className="flex-1 accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                  />
                  <span className="font-mono tabular-nums text-slate-200 w-10 text-right font-medium">
                    {previewStrokeWidth ?? 1.5}px
                  </span>
                </div>
              )}

              {/* Color Presets */}
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-slate-400 font-medium">Color:</span>
                <div className="flex items-center gap-1.5">
                  {["#ffffff", "#06b6d4", "#3b82f6", "#a855f7", "#f97316", "#10b981", "#f43f5e"].map(
                    (hex) => (
                      <motion.button
                        key={hex}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setPreviewColor(hex)}
                        className={`h-5 w-5 rounded-full border transition-transform duration-150 ${
                          previewColor === hex ? "scale-125 border-white ring-2 ring-cyan-500/40" : "border-transparent"
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    )
                  )}
                </div>
              </div>

              {/* Canvas Background Themes */}
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-slate-400 font-medium">Canvas:</span>
                <div className="flex gap-1.5">
                  {(
                    [
                      { id: "dark-grid", label: "Dark Grid" },
                      { id: "light-grid", label: "Light Grid" },
                      { id: "pure-dark", label: "Dark" },
                      { id: "pure-light", label: "Light" },
                    ] as const
                  ).map((bg) => (
                    <motion.button
                      key={bg.id}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setPreviewBg(bg.id)}
                      className={`px-2.5 py-1 text-[10px] rounded-lg border font-medium transition-colors duration-150 ${
                        previewBg === bg.id
                          ? "bg-slate-800 border-cyan-500/40 text-cyan-300"
                          : "bg-slate-950/60 border-white/[0.06] text-slate-500 hover:text-slate-300"
                      }`}
                    >
                      {bg.label}
                    </motion.button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Choreography Tabs & Controls (7 cols) */}
        <div className="lg:col-span-7 flex flex-col rounded-3xl surface-panel p-5">
          {/* Tabs Navigation */}
          <div className="flex items-center gap-2 border-b border-white/[0.08] pb-4 mb-5">
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => setActiveTab("paths")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors duration-150 ${
                activeTab === "paths"
                  ? "bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Layers className="h-4 w-4 stroke-[1.75]" />
              <span>
                Path Choreography (
                <span className="tabular-nums font-mono">{currentVariantData?.paths.length || 0}</span>)
              </span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => setActiveTab("component")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors duration-150 ${
                activeTab === "component"
                  ? "bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Sliders className="h-4 w-4 stroke-[1.75]" />
              <span>Component Wrapper</span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => setActiveTab("export")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors duration-150 ${
                activeTab === "export"
                  ? "bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Code2 className="h-4 w-4 stroke-[1.75]" />
              <span>React Code</span>
            </motion.button>
          </div>

          {/* TAB 1: PATH CHOREOGRAPHY */}
          {activeTab === "paths" && (
            <div className="space-y-4">
              <div className="text-xs text-slate-400 flex items-center justify-between">
                <span>Hover a path to isolate it on canvas. Click to tune motion.</span>
                <span className="text-[11px] text-cyan-400 font-medium tabular-nums">
                  {currentVariantAnim.pathAnimations.length} paths animated
                </span>
              </div>

              {/* Path Card Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {currentVariantData?.paths.map((p) => {
                  const hasAnim = currentVariantAnim.pathAnimations.some((a) => a.pathId === p.id);
                  const isSelected = selectedPathId === p.id;
                  const isHovered = highlightedPathId === p.id;

                  return (
                    <motion.div
                      key={p.id}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setSelectedPathId(p.id)}
                      onMouseEnter={() => setHighlightedPathId(p.id)}
                      onMouseLeave={() => setHighlightedPathId(null)}
                      className={`p-3.5 rounded-2xl border text-xs cursor-pointer transition-colors duration-150 ${
                        isSelected
                          ? "bg-slate-800/90 border-cyan-500/60 shadow-lg shadow-cyan-950/40"
                          : isHovered
                          ? "bg-slate-850/80 border-slate-700"
                          : "bg-slate-950/60 border-white/[0.06] hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2 font-semibold text-slate-200">
                          <span className="font-mono text-[10px] text-slate-500">{p.id}</span>
                          <input
                            type="text"
                            value={p.label}
                            onChange={(e) => handleUpdatePathLabel(p.id, e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-transparent border-b border-transparent hover:border-slate-600 focus:border-cyan-400 focus:outline-none text-slate-200 font-medium w-28 px-0.5 text-xs transition-colors"
                          />
                        </div>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-md capitalize font-medium ${
                            p.role === "body"
                              ? "bg-blue-500/20 text-blue-300"
                              : p.role === "accent"
                              ? "bg-purple-500/20 text-purple-300"
                              : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {p.role || "element"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-400/80">
                        <span className="tabular-nums">
                          Confidence: {Math.round(p.confidence * 100)}%
                        </span>
                        {hasAnim ? (
                          <span className="text-cyan-400 font-medium flex items-center gap-1.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
                            Animated
                          </span>
                        ) : (
                          <span className="text-slate-500">Static</span>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Selected Path Motion Tuning Form */}
              {selectedPathId && (
                <div className="mt-4 p-4 rounded-2xl border border-white/[0.08] bg-slate-950/90 space-y-4">
                  <div className="flex items-center justify-between pb-2.5 border-b border-white/[0.08]">
                    <span className="text-xs font-semibold text-white">
                      Motion Parameters: <span className="text-cyan-400 font-mono">{selectedPathId}</span>
                    </span>

                    {currentSelectedAnim ? (
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        onClick={() => removePathAnimation(selectedPathId)}
                        className="text-[11px] text-rose-400 hover:text-rose-300 font-medium transition-colors"
                      >
                        Remove Motion
                      </motion.button>
                    ) : (
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        onClick={() =>
                          updatePathAnimation(selectedPathId, {
                            type: "translateY",
                            duration: 0.3,
                            intensity: -4,
                          })
                        }
                        className="text-[11px] text-cyan-400 hover:text-cyan-300 font-bold transition-colors"
                      >
                        + Add Motion
                      </motion.button>
                    )}
                  </div>

                  {currentSelectedAnim ? (
                    <div className="space-y-3.5 text-xs">
                      {/* Motion Type & Easing */}
                      <div className="grid grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-slate-400 font-medium mb-1.5">
                            Motion Type
                          </label>
                          <select
                            value={currentSelectedAnim.type}
                            onChange={(e) =>
                              updatePathAnimation(selectedPathId, {
                                type: e.target.value as MotionType,
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/[0.08] text-white focus:outline-none focus:border-cyan-500 text-xs font-medium"
                          >
                            <option value="translateY">Translate Y (Vertical)</option>
                            <option value="translateX">Translate X (Horizontal)</option>
                            <option value="rotate">Rotate (Spin/Tilt)</option>
                            <option value="scale">Scale (Zoom/Pop)</option>
                            <option value="opacity">Opacity (Fade)</option>
                            <option value="pulse">Pulse (Scale Loop)</option>
                            <option value="wiggle">Wiggle (Shake)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-400 font-medium mb-1.5">
                            Easing Curve
                          </label>
                          <select
                            value={currentSelectedAnim.ease}
                            onChange={(e) =>
                              updatePathAnimation(selectedPathId, { ease: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/[0.08] text-white focus:outline-none focus:border-cyan-500 text-xs font-medium"
                          >
                            <option value="easeInOut">easeInOut</option>
                            <option value="easeOut">easeOut (Natural)</option>
                            <option value="easeIn">easeIn</option>
                            <option value="linear">linear</option>
                            <option value="backOut">backOut (Springy)</option>
                            <option value="anticipate">anticipate</option>
                          </select>
                        </div>
                      </div>

                      {/* Intensity Slider */}
                      <div>
                        <div className="flex justify-between mb-1 text-slate-400 font-medium">
                          <span>Intensity / Displacement:</span>
                          <span className="font-mono tabular-nums text-cyan-300 font-semibold">
                            {currentSelectedAnim.intensity}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-50}
                          max={50}
                          value={currentSelectedAnim.intensity}
                          onChange={(e) =>
                            updatePathAnimation(selectedPathId, {
                              intensity: Number(e.target.value),
                            })
                          }
                          className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                        />
                      </div>

                      {/* Duration & Delay */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <div className="flex justify-between mb-1 text-slate-400 font-medium">
                            <span>Duration:</span>
                            <span className="font-mono tabular-nums text-cyan-300 font-semibold">
                              {currentSelectedAnim.duration}s
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.1}
                            max={2.5}
                            step={0.05}
                            value={currentSelectedAnim.duration}
                            onChange={(e) =>
                              updatePathAnimation(selectedPathId, {
                                duration: Number(e.target.value),
                              })
                            }
                            className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                          />
                        </div>

                        <div>
                          <div className="flex justify-between mb-1 text-slate-400 font-medium">
                            <span>Delay:</span>
                            <span className="font-mono tabular-nums text-cyan-300 font-semibold">
                              {currentSelectedAnim.delay}s
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={currentSelectedAnim.delay}
                            onChange={(e) =>
                              updatePathAnimation(selectedPathId, {
                                delay: Number(e.target.value),
                              })
                            }
                            className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="py-6 text-center text-slate-500 text-xs">
                      This path is currently static. Click &quot;+ Add Motion&quot; above to animate it.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: COMPONENT MICRO-INTERACTIONS */}
          {activeTab === "component" && (
            <div className="space-y-4 text-xs">
              <p className="text-slate-400 leading-relaxed">
                Configure wrapper micro-interactions on the entire component container (tactile
                spring-press, hover float, or pulse).
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {(
                  [
                    { type: "none", label: "None (Static)" },
                    { type: "spring-bounce", label: "Spring Bounce" },
                    { type: "scale-press", label: "Scale Press" },
                    { type: "subtle-float", label: "Subtle Float" },
                    { type: "shake", label: "Shake" },
                    { type: "pulse", label: "Pulse" },
                  ] as const
                ).map((opt) => (
                  <motion.button
                    key={opt.type}
                    whileTap={{ scale: 0.96 }}
                    onClick={() =>
                      updateVariantAnimation((prev) => ({
                        ...prev,
                        componentAnimation: { ...prev.componentAnimation, type: opt.type },
                      }))
                    }
                    className={`p-3.5 rounded-2xl border text-left font-medium transition-colors duration-150 ${
                      (currentVariantAnim.componentAnimation?.type || "none") === opt.type
                        ? "bg-slate-800/90 border-cyan-500/60 text-cyan-300 font-bold shadow-md shadow-cyan-950/20"
                        : "bg-slate-950/60 border-white/[0.06] text-slate-400 hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </motion.button>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: CODE EXPORT */}
          {activeTab === "export" && (
            <div className="space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
                <div className="flex items-center gap-2">
                  <span>Target Package:</span>
                  <div className="flex p-0.5 rounded-lg bg-slate-950 border border-white/[0.08]">
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setCodeSyntax("motion")}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors duration-150 ${
                        codeSyntax === "motion"
                          ? "bg-cyan-500 text-slate-950 font-bold"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      motion/react (motion.dev)
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setCodeSyntax("framer-motion")}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors duration-150 ${
                        codeSyntax === "framer-motion"
                          ? "bg-cyan-500 text-slate-950 font-bold"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      framer-motion
                    </motion.button>
                  </div>
                </div>

                <motion.button
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    navigator.clipboard.writeText(generatedCode);
                    setCodeCopied(true);
                    setTimeout(() => setCodeCopied(false), 2000);
                  }}
                  className="flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 font-semibold"
                >
                  {codeCopied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400 stroke-[2.2]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 stroke-[1.75]" />
                  )}
                  <span>{codeCopied ? "Copied Snippet!" : "Copy Code"}</span>
                </motion.button>
              </div>

              <div className="relative rounded-2xl border border-white/[0.08] bg-slate-950 p-4 max-h-[460px] overflow-y-auto font-mono text-[11px] text-slate-300 leading-relaxed shadow-inner">
                <pre>{generatedCode}</pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
