"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, RotateCw, Copy, Check, Save, Plus, Trash2 } from "lucide-react";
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
import { cn } from "@/lib/cn";
import { Button, buttonClass } from "@/components/ui/Button";
import { Chip, Segmented, Slider, Tabs } from "@/components/ui/Controls";
import { Badge, Notice, Select } from "@/components/ui/Display";

const swap = {
  initial: { opacity: 0, scale: 0.25, filter: "blur(4px)" },
  animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
  exit: { opacity: 0, scale: 0.25, filter: "blur(4px)" },
  transition: { type: "spring" as const, duration: 0.3, bounce: 0 },
};

const COLOR_PRESETS = [
  { value: "currentColor", label: "Theme text" },
  { value: "#741de2", label: "Purple" },
  { value: "#4778f5", label: "Blue" },
  { value: "#26bd6c", label: "Green" },
  { value: "#f48e2f", label: "Orange" },
  { value: "#e6483d", label: "Red" },
];

const MOTION_TYPES: { value: MotionType; label: string }[] = [
  { value: "translateY", label: "Move vertical" },
  { value: "translateX", label: "Move horizontal" },
  { value: "rotate", label: "Rotate" },
  { value: "scale", label: "Scale" },
  { value: "opacity", label: "Fade" },
  { value: "pulse", label: "Pulse" },
  { value: "wiggle", label: "Wiggle" },
];

const WRAPPER_TYPES = [
  { type: "none", label: "None" },
  { type: "spring-bounce", label: "Spring bounce" },
  { type: "scale-press", label: "Scale press" },
  { type: "subtle-float", label: "Float" },
  { type: "shake", label: "Shake" },
  { type: "pulse", label: "Pulse" },
] as const;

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
  const [activeTab, setActiveTab] = useState<"preview" | "code">("preview");
  const [selectedPathId, setSelectedPathId] = useState<string | null>(null);
  const [highlightedPathId, setHighlightedPathId] = useState<string | null>(null);

  // Live preview customization controls
  const [previewSize, setPreviewSize] = useState(80);
  const [previewColor, setPreviewColor] = useState("currentColor");
  const [previewStrokeWidth, setPreviewStrokeWidth] = useState<number | undefined>(undefined);
  const [previewBg, setPreviewBg] = useState<"dots" | "plain">("dots");
  const [parityDismissed, setParityDismissed] = useState(false);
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

  const copyCode = () => {
    navigator.clipboard.writeText(generatedCode);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex h-[70vh] items-center justify-center" role="status" aria-label="Loading icon">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  if (!icon) {
    return (
      <div className="mx-auto max-w-4xl py-16 text-center">
        <h2 className="text-xl font-semibold text-fg">Icon not found</h2>
        <Link href="/" className={buttonClass({ variant: "secondary", className: "mt-4" })}>
          Back to Gallery
        </Link>
      </div>
    );
  }

  const linedPathsCount = icon.variants.Lined?.pathCount ?? 0;
  const filledPathsCount = icon.variants.Filled?.pathCount ?? 0;
  const hasParity = linedPathsCount === filledPathsCount;
  const paths = currentVariantData?.paths ?? [];
  const animatedCount = currentVariantAnim.pathAnimations.length;
  const selectedPath = paths.find((p) => p.id === selectedPathId);
  const currentSelectedAnim = currentVariantAnim.pathAnimations.find((a) => a.pathId === selectedPathId);
  const wrapperType = currentVariantAnim.componentAnimation?.type || "none";

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-6 lg:px-8">
      {/* Sub bar */}
      <div className="flex flex-col gap-4 border-b border-line py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" aria-label="Back to Gallery" title="Back to Gallery" className={buttonClass({ variant: "ghost", size: "sm", iconOnly: true })}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold tracking-tight text-fg">{icon.name}</h1>
            <p className="text-xs text-fg-subtle">
              {icon.category} · Motion Studio
            </p>
          </div>
          <div className="ml-1 hidden items-center gap-1.5 md:flex">
            <Badge mono>
              {paths.length} {paths.length === 1 ? "path" : "paths"}
            </Badge>
            {animatedCount > 0 && <Badge tone="purple">{animatedCount} animated</Badge>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            size="sm"
            label="Icon style"
            value={activeVariant}
            onChange={setActiveVariant}
            options={(["Lined", "Filled"] as const).map((v) => ({ value: v, label: v, disabled: !icon.variants[v] }))}
          />
          <Button variant="secondary" onClick={copyCode}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={codeCopied ? "check" : "copy"} {...swap}>
                {codeCopied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
              </motion.span>
            </AnimatePresence>
            {codeCopied ? "Copied" : "Copy component"}
          </Button>
          <Button variant="primary" onClick={handleSaveChanges} disabled={saving}>
            <AnimatePresence mode="wait" initial={false}>
              {saving ? (
                <motion.span
                  key="saving"
                  {...swap}
                  className="block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                />
              ) : (
                <motion.span key={saveSuccess ? "ok" : "save"} {...swap}>
                  {saveSuccess ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
                </motion.span>
              )}
            </AnimatePresence>
            {saveSuccess ? "Saved" : "Save changes"}
          </Button>
        </div>
      </div>

      {!hasParity && icon.variants.Lined && icon.variants.Filled && !parityDismissed && (
        <Notice tone="warning" title="Style parity" className="mt-5" onDismiss={() => setParityDismissed(true)}>
          Lined has <span className="font-mono tabular-nums">{linedPathsCount}</span> paths and Filled has{" "}
          <span className="font-mono tabular-nums">{filledPathsCount}</span>. Motion is kept separate per style.
        </Notice>
      )}

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)_340px]">
        {/* Paths rail */}
        <nav aria-label="Paths" className="lg:sticky lg:top-24">
          <p className="mb-2 px-3 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-fg-subtle">Paths</p>
          <ul className="space-y-0.5">
            {paths.map((p) => {
              const hasAnim = currentVariantAnim.pathAnimations.some((a) => a.pathId === p.id);
              const isSelected = selectedPathId === p.id;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    aria-current={isSelected ? "true" : undefined}
                    onClick={() => setSelectedPathId(p.id)}
                    onMouseEnter={() => setHighlightedPathId(p.id)}
                    onMouseLeave={() => setHighlightedPathId(null)}
                    onFocus={() => setHighlightedPathId(p.id)}
                    onBlur={() => setHighlightedPathId(null)}
                    className={cn(
                      "flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm transition-colors duration-150",
                      "focus-visible:outline-none focus-visible:ring-2",
                      isSelected ? "bg-tile-hover font-medium text-fg" : "text-fg-muted hover:bg-tile hover:text-fg"
                    )}
                  >
                    <span className="font-mono text-xs text-fg-subtle">{p.id}</span>
                    <span className="min-w-0 flex-1 truncate">{p.label}</span>
                    {hasAnim && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-label="Animated" />}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 px-3 text-xs text-fg-subtle">Hover a path to highlight it on the canvas.</p>
        </nav>

        {/* Stage */}
        <section className="min-w-0">
          <Tabs
            label="Stage view"
            value={activeTab}
            onChange={setActiveTab}
            options={[
              { value: "preview", label: "Preview" },
              { value: "code", label: "React code" },
            ]}
          />

          {activeTab === "preview" ? (
            <>
              <div
                className={cn(
                  "relative mt-4 flex min-h-[420px] items-center justify-center rounded-panel border border-line",
                  previewBg === "dots" ? "canvas-dots" : "bg-tile"
                )}
              >
                {currentVariantData ? (
                  <div key={replayKey} className="text-fg">
                    <AnimatedIcon
                      paths={currentVariantData.paths}
                      viewBox={currentVariantData.viewBox}
                      animation={currentVariantAnim}
                      size={previewSize}
                      color={previewColor}
                      strokeWidth={previewStrokeWidth}
                      highlightPathId={highlightedPathId}
                      triggerOverride={previewTrigger}
                    />
                  </div>
                ) : (
                  <span className="text-sm text-fg-subtle">No {activeVariant} data</span>
                )}
              </div>

              {/* Playback */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <Button variant="secondary" size="sm" onClick={() => setReplayKey((k) => k + 1)}>
                  <RotateCw className="h-3.5 w-3.5" />
                  Replay
                </Button>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-fg-muted">Trigger</span>
                  <Segmented
                    size="sm"
                    label="Trigger"
                    value={previewTrigger}
                    onChange={(trig) => {
                      setPreviewTrigger(trig);
                      updateVariantAnimation((prev) => ({ ...prev, trigger: trig }));
                    }}
                    options={(["hover", "click", "loop"] as const).map((t) => ({ value: t, label: t }))}
                  />
                </div>
              </div>

              {/* Preview settings */}
              <div className="mt-6 grid gap-5 rounded-panel border border-line p-5 sm:grid-cols-2">
                <Slider label="Size" value={previewSize} min={24} max={160} onChange={setPreviewSize} format={(v) => `${v}px`} />
                {activeVariant === "Lined" ? (
                  <Slider
                    label="Stroke"
                    value={previewStrokeWidth ?? 1.5}
                    min={0.5}
                    max={3.5}
                    step={0.25}
                    onChange={setPreviewStrokeWidth}
                    format={(v) => `${v}px`}
                  />
                ) : (
                  <div />
                )}
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] font-medium text-fg">Color</span>
                  <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Preview color">
                    {COLOR_PRESETS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        role="radio"
                        aria-checked={previewColor === c.value}
                        aria-label={c.label}
                        title={c.label}
                        onClick={() => setPreviewColor(c.value)}
                        className={cn(
                          "h-6 w-6 rounded-full border border-line-control ring-offset-2 ring-offset-app transition-shadow duration-150",
                          "focus-visible:outline-none focus-visible:ring-2",
                          previewColor === c.value && "ring-2"
                        )}
                        style={{ backgroundColor: c.value === "currentColor" ? "var(--lc-text-primary)" : c.value }}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] font-medium text-fg">Canvas</span>
                  <Segmented
                    size="sm"
                    label="Canvas background"
                    value={previewBg}
                    onChange={setPreviewBg}
                    options={[
                      { value: "dots", label: "Dots" },
                      { value: "plain", label: "Plain" },
                    ]}
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="mt-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <Segmented
                  size="sm"
                  label="Target package"
                  value={codeSyntax}
                  onChange={setCodeSyntax}
                  options={[
                    { value: "motion", label: "motion/react" },
                    { value: "framer-motion", label: "framer-motion" },
                  ]}
                />
                <Button variant="secondary" size="sm" onClick={copyCode}>
                  {codeCopied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                  {codeCopied ? "Copied" : "Copy code"}
                </Button>
              </div>
              <pre className="max-h-[560px] overflow-auto rounded-panel border border-line bg-tile p-5 font-mono text-[13px] leading-relaxed text-fg">
                {generatedCode}
              </pre>
            </div>
          )}
        </section>

        {/* Inspector */}
        <aside className="space-y-6 rounded-panel border border-line bg-tile p-5 lg:col-span-2 xl:sticky xl:top-24 xl:col-span-1">
          {selectedPath ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <input
                    aria-label="Path label"
                    value={selectedPath.label}
                    onChange={(e) => handleUpdatePathLabel(selectedPath.id, e.target.value)}
                    className="-mx-1 w-full rounded-md bg-transparent px-1 text-base font-semibold text-fg hover:bg-track focus:bg-field focus:outline-none focus:ring-2"
                  />
                  <p className="mt-0.5 text-xs text-fg-subtle">
                    <span className="font-mono">{selectedPath.id}</span> · {selectedPath.role || "element"} ·{" "}
                    {Math.round(selectedPath.confidence * 100)}% confidence
                  </p>
                </div>
                {currentSelectedAnim && (
                  <Button
                    variant="ghost"
                    size="sm"
                    iconOnly
                    aria-label="Remove motion from this path"
                    onClick={() => removePathAnimation(selectedPath.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>

              {currentSelectedAnim ? (
                <>
                  <div>
                    <p className="mb-2 text-[13px] font-medium text-fg">Motion</p>
                    <div className="flex flex-wrap gap-1.5">
                      {MOTION_TYPES.map((m) => (
                        <Chip
                          key={m.value}
                          selected={currentSelectedAnim.type === m.value}
                          onClick={() => updatePathAnimation(selectedPath.id, { type: m.value })}
                          className="h-7 px-3 text-xs"
                        >
                          {m.label}
                        </Chip>
                      ))}
                    </div>
                  </div>
                  <Slider
                    label="Intensity"
                    value={currentSelectedAnim.intensity}
                    min={-50}
                    max={50}
                    onChange={(v) => updatePathAnimation(selectedPath.id, { intensity: v })}
                  />
                  <Slider
                    label="Duration"
                    value={currentSelectedAnim.duration}
                    min={0.1}
                    max={2.5}
                    step={0.05}
                    onChange={(v) => updatePathAnimation(selectedPath.id, { duration: v })}
                    format={(v) => `${v.toFixed(2)} s`}
                  />
                  <Slider
                    label="Delay"
                    value={currentSelectedAnim.delay}
                    min={0}
                    max={1}
                    step={0.05}
                    onChange={(v) => updatePathAnimation(selectedPath.id, { delay: v })}
                    format={(v) => `${v.toFixed(2)} s`}
                  />
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="ease" className="text-[13px] font-medium text-fg">
                      Easing
                    </label>
                    <Select
                      id="ease"
                      value={currentSelectedAnim.ease}
                      onChange={(e) => updatePathAnimation(selectedPath.id, { ease: e.target.value })}
                    >
                      <option value="easeInOut">easeInOut</option>
                      <option value="easeOut">easeOut</option>
                      <option value="easeIn">easeIn</option>
                      <option value="linear">linear</option>
                      <option value="backOut">backOut (springy)</option>
                      <option value="anticipate">anticipate</option>
                    </Select>
                  </div>
                </>
              ) : (
                <div className="rounded-tile border border-dashed border-line-control p-5 text-center">
                  <p className="text-sm text-fg-muted">This path is static.</p>
                  <Button
                    variant="primary"
                    size="sm"
                    className="mt-3"
                    onClick={() =>
                      updatePathAnimation(selectedPath.id, { type: "translateY", duration: 0.3, intensity: -4 })
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add motion
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-fg-muted">Select a path to tune its motion.</p>
          )}

          <div className="border-t border-line pt-5">
            <p className="text-[13px] font-medium text-fg">Whole icon</p>
            <p className="mb-3 mt-0.5 text-xs text-fg-subtle">Motion on the wrapper, on top of path motion.</p>
            <div className="flex flex-wrap gap-1.5">
              {WRAPPER_TYPES.map((opt) => (
                <Chip
                  key={opt.type}
                  selected={wrapperType === opt.type}
                  className="h-7 px-3 text-xs"
                  onClick={() =>
                    updateVariantAnimation((prev) => ({
                      ...prev,
                      componentAnimation: { ...prev.componentAnimation, type: opt.type },
                    }))
                  }
                >
                  {opt.label}
                </Chip>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
