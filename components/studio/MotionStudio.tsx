"use client";

import "dialkit/styles.css";
import { DialRoot } from "dialkit";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, Check, Copy, RotateCw } from "@/components/ui/brand-icons";
import { LiveIcon, type LiveIconHandle } from "@/components/icon/LiveIcon";
import { PanelBridge } from "@/components/studio/PanelBridge";
import { specHolds } from "@/components/gallery/parts";
import { DIAL_ACTIONS, sameMotion, shapeKey } from "@/lib/motion/dial";
import { RECIPES } from "@/lib/motion/recipes";
import type { IconMotion, IconStyle, MotionSpec } from "@/lib/motion/types";
import type { IconMetadata } from "@/lib/types";
import { generateSpecComponent } from "@/lib/codegen/spec";
import { cn } from "@/lib/utils/cn";
import { useTheme } from "@/components/ui/Theme";
import { Button, buttonClass } from "@/components/ui/Button";
import { Segmented, Slider, Tabs } from "@/components/ui/Controls";
import { Badge, Notice } from "@/components/ui/Display";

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

const STATUS_TONE = { auto: "gray", reviewed: "green", custom: "purple" } as const;

/**
 * Motion Studio for one icon: a large preview on the icon's MotionSpec, the DialKit panel
 * to tune it, and the exported lucide-animated-style component.
 * Owner mode (local dev) adds "Save as default", which writes db/motion/**.
 */
export function MotionStudio({
  icon,
  motion: initial,
  ownerMode,
}: {
  icon: IconMetadata;
  motion: IconMotion;
  ownerMode: boolean;
}) {
  const { theme } = useTheme();
  const styles = (["Lined", "Filled"] as const).filter((v) => icon.variants[v] && initial[v]);
  const [variant, setVariant] = useState<IconStyle>(styles[0] ?? "Lined");
  const [defaults, setDefaults] = useState(initial);
  const [specs, setSpecs] = useState(initial);
  const [resetNonce, setResetNonce] = useState(0);
  const [hoverPart, setHoverPart] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [size, setSize] = useState(160);
  const [strokeWidth, setStrokeWidth] = useState(1.5);
  const [color, setColor] = useState("currentColor");
  const [bg, setBg] = useState<"dots" | "plain">("dots");
  const [syntax, setSyntax] = useState<"motion" | "framer-motion">("motion");
  const [copied, setCopied] = useState(false);
  const [parityDismissed, setParityDismissed] = useState(false);
  const previewRef = useRef<LiveIconHandle>(null);

  const data = icon.variants[variant];
  const spec = specs[variant] ?? null;
  const base = defaults[variant] ?? null;
  const modified = Boolean(spec && base && !sameMotion(spec, base));

  const flash = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1600);
  }, []);

  // Play once; hold recipes (e.g. a gear turn) are released after a beat.
  const playPreview = useCallback(() => {
    previewRef.current?.replay();
    if (spec && specHolds(spec) && spec.trigger !== "loop") {
      window.setTimeout(() => previewRef.current?.stopAnimation(), 1100);
    }
  }, [spec]);

  // Play on open and whenever the style changes; auto-replay (debounced) when the panel edits it.
  const specJson = JSON.stringify(spec);
  useEffect(() => {
    if (!spec || spec.trigger === "loop" || spec.trigger === "mount") return;
    const t = window.setTimeout(playPreview, 220);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [specJson, variant]);

  const code = useMemo(
    () =>
      spec && data
        ? generateSpecComponent(icon, variant, spec, {
            size: 24,
            strokeWidth: variant === "Lined" ? strokeWidth : undefined,
            syntax,
          })
        : "",
    [icon, variant, spec, data, strokeWidth, syntax]
  );

  const copyCode = () => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const onAction = useCallback(
    async (action: string) => {
      if (!spec) return;
      if (action === DIAL_ACTIONS.replay) playPreview();
      if (action === DIAL_ACTIONS.reset) {
        setSpecs((s) => ({ ...s, [variant]: defaults[variant] }));
        setResetNonce((n) => n + 1);
      }
      if (action === DIAL_ACTIONS.copy) {
        await navigator.clipboard.writeText(JSON.stringify(spec, null, 2));
        flash("Spec copied");
      }
      if (action === DIAL_ACTIONS.save) {
        const res = await fetch("/api/motion", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(spec),
        });
        if (res.ok) setDefaults((d) => ({ ...d, [variant]: { ...spec, status: "custom" } }));
        flash(res.ok ? "Saved as default" : "Save failed");
      }
    },
    [spec, variant, defaults, playPreview, flash]
  );

  const linedCount = icon.variants.Lined?.pathCount ?? 0;
  const filledCount = icon.variants.Filled?.pathCount ?? 0;
  const panelId = spec ? `${shapeKey(spec)}#${resetNonce}` : "none";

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
            <p className="text-xs text-fg-subtle">{icon.category} · Motion Studio</p>
          </div>
          <div className="ml-1 hidden items-center gap-1.5 md:flex">
            {data && (
              <Badge mono>
                {data.pathCount} {data.pathCount === 1 ? "path" : "paths"}
              </Badge>
            )}
            {base && <Badge tone={STATUS_TONE[base.status]}>{base.status}</Badge>}
            {modified && <Badge tone="orange">Modified</Badge>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            size="sm"
            label="Icon style"
            value={variant}
            onChange={setVariant}
            options={(["Lined", "Filled"] as const).map((v) => ({
              value: v,
              label: v,
              disabled: !icon.variants[v] || !initial[v],
            }))}
          />
          <Button variant="primary" onClick={copyCode} disabled={!code}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={copied ? "check" : "copy"} {...swap}>
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </motion.span>
            </AnimatePresence>
            {copied ? "Copied" : "Copy component"}
          </Button>
        </div>
      </div>

      {linedCount !== filledCount && icon.variants.Lined && icon.variants.Filled && !parityDismissed && (
        <Notice tone="warning" title="Style parity" className="mt-5" onDismiss={() => setParityDismissed(true)}>
          Lined has <span className="font-mono tabular-nums">{linedCount}</span> paths and Filled has{" "}
          <span className="font-mono tabular-nums">{filledCount}</span>. Motion is designed separately per style.
        </Notice>
      )}

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="min-w-0">
          <Tabs
            label="Stage view"
            value={tab}
            onChange={setTab}
            options={[
              { value: "preview", label: "Preview" },
              { value: "code", label: "React code" },
            ]}
          />

          {!spec || !data ? (
            <p className="mt-6 text-sm text-fg-muted">No {variant} motion for this icon yet.</p>
          ) : tab === "preview" ? (
            <>
              <div
                className={cn(
                  "relative mt-4 flex min-h-[420px] cursor-pointer items-center justify-center rounded-panel border border-line",
                  bg === "dots" ? "canvas-dots" : "bg-tile"
                )}
                onMouseEnter={() => spec.trigger === "hover" && previewRef.current?.startAnimation()}
                onMouseLeave={() => spec.trigger === "hover" && previewRef.current?.stopAnimation()}
                onClick={() => spec.trigger === "click" && playPreview()}
              >
                <LiveIcon
                  ref={previewRef}
                  paths={data.paths}
                  viewBox={data.viewBox}
                  spec={spec}
                  size={size}
                  strokeWidth={variant === "Lined" ? strokeWidth : undefined}
                  highlightPartId={hoverPart}
                  showOrigin={hoverPart !== null}
                  style={{ color: color === "currentColor" ? undefined : color }}
                  className="text-fg"
                />
                <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center gap-1.5">
                  {spec.parts.map((p) => (
                    <span
                      key={p.id}
                      onMouseEnter={() => setHoverPart(p.id)}
                      onMouseLeave={() => setHoverPart(null)}
                      className="rounded-lg border border-line-control bg-raised px-2 py-1 text-xs text-fg hover:border-line-selected"
                    >
                      {p.label} <span className="text-fg-subtle">{RECIPES[p.recipe].label}</span>
                    </span>
                  ))}
                  <span className="ml-auto text-xs text-fg-subtle">
                    {spec.trigger === "hover" ? "Hover to play" : spec.trigger === "click" ? "Click to play" : `Plays on ${spec.trigger}`}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <Button variant="secondary" size="sm" onClick={playPreview}>
                  <RotateCw className="h-3.5 w-3.5" />
                  Replay
                </Button>
                <span className="text-xs text-fg-subtle">Hover a part to see its pivot.</span>
              </div>

              {/* Preview settings */}
              <div className="mt-6 grid gap-5 rounded-panel border border-line p-5 sm:grid-cols-2">
                <Slider label="Size" value={size} min={24} max={240} onChange={setSize} format={(v) => `${v}px`} />
                {variant === "Lined" ? (
                  <Slider
                    label="Stroke"
                    value={strokeWidth}
                    min={0.5}
                    max={3.5}
                    step={0.25}
                    onChange={setStrokeWidth}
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
                        aria-checked={color === c.value}
                        aria-label={c.label}
                        title={c.label}
                        onClick={() => setColor(c.value)}
                        className={cn(
                          "h-6 w-6 rounded-full border border-line-control ring-offset-2 ring-offset-app transition-shadow duration-150",
                          "focus-visible:outline-none focus-visible:ring-2",
                          color === c.value && "ring-2"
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
                    value={bg}
                    onChange={setBg}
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
                  value={syntax}
                  onChange={setSyntax}
                  options={[
                    { value: "motion", label: "motion/react" },
                    { value: "framer-motion", label: "framer-motion" },
                  ]}
                />
                <Button variant="secondary" size="sm" onClick={copyCode}>
                  {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy code"}
                </Button>
              </div>
              <pre className="max-h-[560px] overflow-auto rounded-panel border border-line bg-tile p-5 font-mono text-[13px] leading-relaxed text-fg">
                {code}
              </pre>
            </div>
          )}
        </section>

        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          {spec && (
            <PanelBridge
              key={panelId}
              panelId={panelId}
              spec={spec}
              title={`${icon.name} · ${variant}`}
              ownerMode={ownerMode}
              onChange={(next) => setSpecs((s) => ({ ...s, [variant]: next }))}
              onAction={onAction}
            />
          )}
          <DialRoot mode="inline" theme={theme} productionEnabled />
          {toast && <div className="mt-3 rounded-lg bg-track px-3 py-2 text-sm text-fg">{toast}</div>}
        </aside>
      </div>
    </div>
  );
}
