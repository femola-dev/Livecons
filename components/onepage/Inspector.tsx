"use client";

import { Select } from "@/components/ui/Dropdown";

import "dialkit/styles.css";
import { DialRoot } from "dialkit";
import { AnimatePresence, motion } from "motion/react";
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { LiveIcon, type LiveIconHandle } from "@/components/icon/LiveIcon";
import { COLORS } from "@/components/gallery/modules";
import type { Gallery } from "@/components/gallery/useGallery";
import { PanelBridge } from "@/components/studio/PanelBridge";
import { Slider } from "@/components/ui/Controls";
import { useTheme } from "@/components/ui/Theme";
import { generateSpecComponent } from "@/lib/codegen/spec";
import { generateStaticSvg } from "@/lib/codegen/svg";
import { DIAL_ACTIONS, shapeKey } from "@/lib/motion/dial";
import { RECIPES } from "@/lib/motion/recipes";
import type { MotionPart, MotionSpec, RecipeId } from "@/lib/motion/types";
import type { IconMetadata, IconVariant } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { Icon } from "@/components/ui/brand-icons";
import { Kbd, Label, Pressable, ScrollArea, Segmented, StatusPill, Swap } from "./micro";
import { useSprings } from "./physics";
import { OWNER_MODE, type OnePage } from "./useOnePage";

/** Header icon buttons are 32px on desktop and grow to 40px where the inspector is a touch sheet. */
const TOUCH = "max-lg:h-10 max-lg:w-10";
const holds = (spec: MotionSpec | null) => Boolean(spec?.parts.some((p) => RECIPES[p.recipe].hold));
const TRIGGER_HINT: Record<MotionSpec["trigger"], string> = {
  hover: "Hover to bring it to life", click: "Click to bring it to life", loop: "A little motion, on repeat", mount: "Plays when it appears",
};

/* ================================================================== Preview */

export type PreviewHandle = { replay: () => void };

/** The dotted canvas with one live icon. Click or hover plays it; the parent can replay it too. */
export const Preview = forwardRef<PreviewHandle, {
  icon: IconMetadata; variant: IconVariant; spec: MotionSpec | null; size: number; stroke: number; color: string;
  paused?: boolean; highlight?: string | null; showOrigin?: boolean; rate?: number; plain?: boolean; className?: string; children?: React.ReactNode;
}>(function Preview({ icon, variant, spec, size, stroke, color, paused = false, highlight = null, showOrigin = false, rate = 1, plain = false, className, children }, ref) {
  const live = useRef<LiveIconHandle>(null);
  const { band, reduced } = useSprings();
  const data = icon.variants[variant];
  const play = useCallback(() => {
    if (paused || !spec) return;
    live.current?.replay();
    if (holds(spec) && spec.trigger !== "loop") window.setTimeout(() => live.current?.stopAnimation(), 1100 / rate);
  }, [paused, spec, rate]);
  useImperativeHandle(ref, () => ({ replay: play }), [play]);

  // Loop and mount specs play on their own; everything else plays once whenever the motion changes.
  const specJson = JSON.stringify(spec);
  useEffect(() => {
    if (!spec) return;
    if (paused) { live.current?.stopAnimation(); return; }
    if (spec.trigger === "loop") { live.current?.startAnimation(); return; }
    const t = window.setTimeout(play, 240);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [specJson, paused, icon.id, variant]);

  return (
    <div
      className={cn("relative flex items-center justify-center overflow-hidden rounded-2xl border border-line", plain ? "bg-tile" : "canvas-dots", className)}
      onMouseEnter={() => { if (spec?.trigger === "hover" && !paused) live.current?.startAnimation(); }}
      onMouseLeave={() => { if (spec?.trigger === "hover") live.current?.stopAnimation(); }}
    >
      <motion.button type="button" aria-label={`Replay ${icon.name} animation`} onClick={play}
        key={`${icon.id}/${variant}`} initial={reduced ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={band}
        whileTap={{ scale: 0.96 }}
        className="rounded-xl p-2 text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" style={color === "currentColor" ? undefined : { color }}>
        {data && <LiveIcon ref={live} paths={data.paths} viewBox={data.viewBox} spec={spec} size={size} strokeWidth={variant === "Lined" ? stroke : undefined}
          highlightPartId={highlight} showOrigin={showOrigin} playbackRate={rate} />}
      </motion.button>
      {children}
    </div>
  );
});

/* ================================================================== Customize inspector (Library) */

type Tab = "appearance" | "motion" | "code";
const TABS: Tab[] = ["appearance", "motion", "code"];

function CopyBar({ icon, variant, code, format, s }: { icon: IconMetadata; variant: IconVariant; code: string; format: "react" | "svg"; s: OnePage }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => setCopied(false), [code]);
  const copy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      s.toast(format === "react" ? "Component copied" : "SVG copied");
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      s.toast("Clipboard unavailable — use download", "warn");
    }
  };
  const download = () => {
    if (!code) return;
    const url = URL.createObjectURL(new Blob([code], { type: format === "svg" ? "image/svg+xml" : "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${icon.name.replace(/[^a-zA-Z0-9]/g, "")}${variant}Icon.${format === "svg" ? "svg" : "tsx"}`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    s.toast("Download started");
  };
  return (
    <div className="flex gap-2">
      <Pressable tone="primary" size="lg" className="flex-1" onClick={copy} disabled={!code}>
        <Swap id={copied ? "done" : "copy"}>{copied ? <Icon.check size={15} /> : <Icon.copy size={15} />}</Swap>
        {copied ? "Copied" : format === "react" ? "Copy component" : "Copy SVG"}
      </Pressable>
      <Pressable tone="outline" size="lg" iconOnly aria-label={format === "react" ? "Download React component" : "Download SVG"} onClick={download} disabled={!code}><Icon.download size={16} /></Pressable>
    </div>
  );
}

/** Right module in Library: make the selected icon yours, then copy it. */
export function CustomizeInspector({ g, s, icon, onClose }: { g: Gallery; s: OnePage; icon: IconMetadata; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>("appearance");
  const [dir, setDir] = useState(1);
  const [format, setFormat] = useState<"react" | "svg">("react");
  const [highlight, setHighlight] = useState<string | null>(null);
  const { band, reduced } = useSprings();
  const { size, stroke, color } = s.appearance;
  const variant = g.variant;
  const spec = s.specOf(icon.id, variant);
  const modified = s.isModified(icon.id, variant);
  const isSaved = s.saved.includes(icon.id);

  const code = useMemo(() => {
    if (format === "svg") return generateStaticSvg(icon, variant, size, stroke, color);
    if (!spec) return "";
    return generateSpecComponent(icon, variant, spec, { size, strokeWidth: variant === "Lined" ? stroke : undefined, color });
  }, [icon, variant, spec, size, stroke, color, format]);

  const changeTab = (next: Tab) => { setDir(TABS.indexOf(next) >= TABS.indexOf(tab) ? 1 : -1); setTab(next); };
  const patch = (next: Partial<MotionSpec>) => { if (spec) s.editSpec({ ...spec, ...next, status: "custom" }); };
  const setRecipe = (id: string, recipe: RecipeId) => {
    if (!spec) return;
    const def = RECIPES[recipe];
    patch({ parts: spec.parts.map((part): MotionPart => part.id === id
      ? { ...part, recipe, params: Object.fromEntries(Object.entries(def.params).map(([key, p]) => [key, p.default])), transition: def.defaultTransition }
      : part) });
  };
  const first = spec?.parts[0]?.transition;
  const duration = first ? (first.type === "easing" ? first.duration : first.visualDuration ?? 0.6) : 0.6;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-[52px] shrink-0 items-center justify-between border-b border-line pl-4 pr-2">
        <span className="flex items-center gap-2 text-xs font-semibold"><Icon.settings size={14} className="text-fg-muted" />Customize</span>
        <div className="flex items-center">
          <Pressable iconOnly size="sm" aria-label={`${isSaved ? "Remove" : "Save"} ${icon.name}`} aria-pressed={isSaved} onClick={() => s.toggleSaved(icon.id)} className={cn(TOUCH, isSaved && "text-fg-accent")}>
            <Swap id={isSaved ? "saved" : "save"}><Icon.bookmark size={15} /></Swap>
          </Pressable>
          <Pressable iconOnly size="sm" aria-label="Close inspector" className={cn("op-close-inspector", TOUCH)} onClick={onClose}><Icon.close size={15} /></Pressable>
        </div>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="p-4 pb-3">
          <div className="mb-3 min-w-0">
            <h2 className="truncate text-base font-semibold tracking-tight">{icon.name}</h2>
            <p className="mt-0.5 text-xs text-fg-muted">{icon.category}<span className="mx-1.5 text-fg-subtle">/</span>{variant}<span className="mx-1.5 text-fg-subtle">/</span>{icon.variants[variant]?.pathCount} paths</p>
          </div>
          <Preview icon={icon} variant={variant} spec={spec} size={Math.min(size * 3, 150)} stroke={stroke} color={color} paused={g.paused} highlight={highlight} className="h-[172px] rounded-xl">
            <span className="pointer-events-none absolute left-2 top-2 rounded border border-line bg-app px-2 py-1 font-mono text-[10px] text-fg-muted">{size} px · {size * 3 > 150 ? "fit" : "3×"}</span>
          </Preview>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-fg-muted"><span className="h-1 w-1 shrink-0 rounded-full bg-accent" /><span className="truncate">{spec ? TRIGGER_HINT[spec.trigger] : "Static icon"}</span></span>
            <Pressable size="sm" tone="soft" onClick={() => s.setView("studio")} disabled={!spec}><Icon.studio size={13} />Open in Studio</Pressable>
          </div>
        </div>

        <Segmented variant="underline" label="Inspector modules" className="px-4" value={tab} onChange={changeTab}
          options={[{ value: "appearance", label: "Appearance", icon: Icon.appearance }, { value: "motion", label: "Motion", icon: Icon.motion }, { value: "code", label: "Code", icon: Icon.code }]} />

        <div className="overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.div key={tab} custom={dir} className="space-y-5 p-4"
              initial={reduced ? { opacity: 0 } : { opacity: 0, x: dir * 36 }} animate={{ opacity: 1, x: 0 }} exit={reduced ? { opacity: 0 } : { opacity: 0, x: dir * -36 }} transition={band}>
              {tab === "appearance" && <>
                <div>
                  <Label aside="px">Icon size</Label>
                  <Segmented label="Icon size" className="flex w-full" value={String(size)} onChange={(v) => s.setAppearance({ size: Number(v) })}
                    options={[16, 24, 32, 48, 64].map((v) => ({ value: String(v), label: <span className="font-mono">{v}</span> }))} />
                </div>
                <div>
                  <Label aside={color === "currentColor" ? "Auto" : color.toUpperCase()}>Color</Label>
                  <div className="flex justify-between gap-1" role="radiogroup" aria-label="Icon color">
                    {COLORS.map((item) => {
                      const active = color === item.value;
                      return (
                        <button key={item.value} type="button" role="radio" aria-label={item.label} aria-checked={active} title={item.label} onClick={() => s.setAppearance({ color: item.value })}
                          className="group relative flex h-10 w-10 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                          {active && <motion.span layoutId="op-swatch" transition={band} className="absolute inset-0.5 rounded-full border-2 border-accent" />}
                          <span className="op-swatch h-6 w-6 rounded-full border border-line" style={{ background: item.swatch }} />
                        </button>
                      );
                    })}
                  </div>
                </div>
                {variant === "Lined" && <Slider label="Stroke weight" value={stroke} min={0.75} max={3} step={0.25} onChange={(v) => s.setAppearance({ stroke: v })} format={(v) => `${v} px`} />}
                <Pressable size="sm" onClick={() => s.setAppearance({ size: 24, stroke: 1.5, color: "currentColor" })}><Icon.reset size={12} />Reset appearance</Pressable>
              </>}

              {tab === "motion" && (spec ? <>
                <div>
                  <Label>Plays</Label>
                  <Segmented label="Motion trigger" className="flex w-full" value={spec.trigger} onChange={(v) => patch({ trigger: v })}
                    options={[{ value: "hover", label: "Hover" }, { value: "click", label: "Click" }, { value: "loop", label: "Loop" }, { value: "mount", label: "Mount" }]} />
                </div>
                <Slider label="Duration" value={duration} min={0.1} max={2} step={0.1} format={(v) => `${v.toFixed(1)} s`}
                  onChange={(value) => patch({ parts: spec.parts.map((part) => ({ ...part, transition: part.transition.type === "easing" ? { ...part.transition, duration: value } : { type: "spring", visualDuration: value, bounce: 0 } })) })} />
                <div>
                  <Label aside={`${spec.parts.length} ${spec.parts.length === 1 ? "part" : "parts"}`}>Moving parts</Label>
                  <div className="space-y-1.5">
                    {spec.parts.map((part) => (
                      <div key={part.id} className="flex items-center gap-2 rounded-[10px] border border-line bg-tile py-0.5 pl-3 pr-1 transition-colors duration-150 hover:border-line-selected"
                        onMouseEnter={() => setHighlight(part.id)} onMouseLeave={() => setHighlight(null)}>
                        <span className="min-w-0 flex-1 truncate text-xs" title={part.label}>{part.label}</span>
                        <Select aria-label={`${part.label} animation`} value={part.recipe} onValueChange={(value) => setRecipe(part.id, value as RecipeId)}
                          className="h-10 w-[140px] max-w-[55%] rounded-lg bg-transparent text-xs text-fg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                          {Object.values(RECIPES).filter((r) => variant === "Lined" || !r.pathLevel).map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                        </Select>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Pressable size="sm" tone="outline" onClick={() => s.setView("studio")}><Icon.tune size={13} />Fine-tune in Studio</Pressable>
                  <AnimatePresence initial={false}>
                    {modified && (
                      <motion.span key="modified" className="flex items-center gap-2" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={band}>
                        {OWNER_MODE && <Pressable size="sm" tone="soft" onClick={() => s.persist({ ...spec, status: "custom" }, "Saved as default")}>Save as default</Pressable>}
                        <Pressable size="sm" onClick={() => s.resetSpec(icon.id, variant)}><Icon.reset size={12} />Reset</Pressable>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
                <p className="text-[11px] leading-relaxed text-fg-subtle">{OWNER_MODE ? "Edits stay in this session until you save them as the default." : "Edits apply to this session and to the code you copy."}</p>
              </> : <p className="text-xs leading-relaxed text-fg-muted">This icon has no {variant} motion yet. You can still restyle it and export a static SVG.</p>)}

              {tab === "code" && <>
                <div>
                  <Label>Export as</Label>
                  <Segmented label="Export format" className="flex w-full" value={format} onChange={setFormat} options={[{ value: "react", label: "React · animated" }, { value: "svg", label: "SVG · static" }]} />
                </div>
                <pre tabIndex={0} aria-label="Generated icon code" className="max-h-64 overflow-auto rounded-xl border border-line bg-tile p-3 font-mono text-[10px] leading-relaxed text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"><code>{code || "No animation for this style. Choose SVG to export this icon."}</code></pre>
                <p className="text-[11px] leading-relaxed text-fg-subtle">{format === "react" ? "Uses motion/react. Your size, colour, stroke and motion edits are included." : "A lightweight SVG with your size, colour and stroke."}</p>
              </>}
            </motion.div>
          </AnimatePresence>
        </div>
      </ScrollArea>

      <div className="shrink-0 border-t border-line p-3.5">
        <CopyBar icon={icon} variant={variant} code={code} format={format} s={s} />
      </div>
    </div>
  );
}

/** What the pinned inspector shows before anything is selected, so the dock never has to appear on a click. */
export function EmptyInspector({ loading, tune }: { loading: boolean; tune: boolean }) {
  const { reduced } = useSprings();
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-[52px] shrink-0 items-center border-b border-line px-4">
        <span className="flex items-center gap-2 text-xs font-semibold">{tune ? <Icon.tune size={14} className="text-fg-muted" /> : <Icon.settings size={14} className="text-fg-muted" />}{tune ? "Tune motion" : "Customize"}</span>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 pb-10 text-center">
        <motion.span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-subtle text-fg-accent"
          animate={reduced ? undefined : { y: [0, -5, 0] }} transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}>
          <Icon.cursor size={22} />
        </motion.span>
        <p className="text-sm font-semibold">{loading ? "Getting the library ready…" : "Pick an icon"}</p>
        {!loading && <p className="max-w-[240px] text-[13px] leading-relaxed text-fg-muted">{tune ? "Its motion controls open here." : "Its size, colour, motion and code open here, ready to copy."}</p>}
      </div>
    </div>
  );
}

/* ================================================================== Tune inspector (Studio + Review) */

/**
 * Right module in Studio and Review: the full DialKit panel for the selected icon.
 * Review adds the authored intent, a preview and the approve / step controls.
 */
export function TuneInspector({ g, s, icon, onClose }: { g: Gallery; s: OnePage; icon: IconMetadata; onClose?: () => void }) {
  const { theme } = useTheme();
  const preview = useRef<PreviewHandle>(null);
  const [nonce, setNonce] = useState(0);
  const { band } = useSprings();
  const review = s.view === "review";
  const variant = g.variant;
  const spec = s.specOf(icon.id, variant);
  const status = s.statusOf(icon.id, variant);
  const modified = s.isModified(icon.id, variant);

  const approve = useCallback(async () => {
    if (!OWNER_MODE || !spec) return;
    const ok = await s.persist({ ...spec, status: "reviewed" }, modified ? "Saved and approved" : "Approved");
    if (ok) s.step(1);
  }, [spec, modified, s]);

  // Review keys: R approves, Space replays (J/K live in the shell and work everywhere).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, select, [role=combobox], [role=listbox], button, [contenteditable], [class*='dialkit']")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === " ") { e.preventDefault(); window.dispatchEvent(new CustomEvent("op:replay")); preview.current?.replay(); }
      else if (e.key.toLowerCase() === "r" && review) approve();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [review, approve]);

  const onAction = useCallback(async (action: string) => {
    if (!spec) return;
    if (action === DIAL_ACTIONS.replay) { window.dispatchEvent(new CustomEvent("op:replay")); preview.current?.replay(); }
    if (action === DIAL_ACTIONS.reset) { s.resetSpec(icon.id, variant); setNonce((n) => n + 1); }
    if (action === DIAL_ACTIONS.copy) {
      try { await navigator.clipboard.writeText(JSON.stringify(spec, null, 2)); s.toast("Spec copied"); } catch { s.toast("Clipboard unavailable", "warn"); }
    }
    if (action === DIAL_ACTIONS.save) await s.persist({ ...spec, status: "custom" }, "Saved as default");
  }, [spec, s, icon.id, variant]);

  const panelId = spec ? `${shapeKey(spec)}#${nonce}` : "none";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className={cn("flex h-[52px] shrink-0 items-center justify-between gap-2 border-b border-line pl-4", onClose ? "pr-2" : "pr-4")}>
        <span className="flex min-w-0 items-center gap-2 text-xs font-semibold"><Icon.tune size={14} className="shrink-0 text-fg-muted" /><span className="truncate">{review ? "Review" : "Tune motion"}</span></span>
        <div className="flex items-center gap-1">
          {status && <StatusPill status={status} />}
          {onClose && <Pressable iconOnly size="sm" aria-label="Close panel" className={cn("op-close-inspector", TOUCH)} onClick={onClose}><Icon.close size={15} /></Pressable>}
        </div>
      </div>
      <ScrollArea className="min-h-0 flex-1" contentClassName="p-4">
        {review && (
          <div className="mb-4">
            <h2 className="truncate text-base font-semibold tracking-tight">{icon.name}</h2>
            <p className="mt-0.5 text-xs text-fg-muted">{icon.category}<span className="mx-1.5 text-fg-subtle">/</span>{variant}<span className="mx-1.5 text-fg-subtle">/</span>{spec?.source ?? "hand-tuned"}</p>
            {spec?.intent && <p className="mt-3 text-[13px] leading-relaxed text-fg-muted">{spec.intent}</p>}
            <Preview ref={preview} icon={icon} variant={variant} spec={spec} size={104} stroke={1.5} color="currentColor" rate={s.playbackRate} className="mt-3 h-[172px] rounded-xl" />
            <div className="mt-3 flex gap-2">
              {OWNER_MODE && (
                <Pressable tone="primary" className="flex-1" onClick={approve} disabled={!spec}>
                  <Icon.approve size={15} />{modified ? "Save & approve" : "Approve & next"}<span className="ml-0.5 font-mono text-[10px] opacity-70">R</span>
                </Pressable>
              )}
              <Pressable tone="outline" className={OWNER_MODE ? undefined : "flex-1"} onClick={() => s.step(-1)} aria-label="Previous icon (K)"><Icon.chevronLeft size={14} /><Kbd>K</Kbd></Pressable>
              <Pressable tone="outline" className={OWNER_MODE ? undefined : "flex-1"} onClick={() => s.step(1)} aria-label="Next icon (J)"><Kbd>J</Kbd><Icon.chevronRight size={14} /></Pressable>
            </div>
          </div>
        )}
        {spec ? (
          <motion.div key={`${icon.id}/${variant}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={band} >
            <PanelBridge key={panelId} panelId={panelId} spec={spec} title={`${icon.name} · ${variant}`} ownerMode={OWNER_MODE}
              onChange={(next) => s.editSpec(next)} onAction={onAction} />
            <DialRoot mode="inline" theme={theme} productionEnabled />
          </motion.div>
        ) : (
          <p className="text-xs leading-relaxed text-fg-muted">No {variant} motion for this icon yet.</p>
        )}
      </ScrollArea>
    </div>
  );
}
