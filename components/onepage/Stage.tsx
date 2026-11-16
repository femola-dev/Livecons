"use client";

import { AnimatePresence, motion } from "motion/react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { COLORS } from "@/components/gallery/modules";
import type { Gallery } from "@/components/gallery/useGallery";
import { Slider } from "@/components/ui/Controls";
import { generateSpecComponent } from "@/lib/codegen/spec";
import { RECIPES } from "@/lib/motion/recipes";
import type { IconMetadata } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { Icon } from "@/components/ui/brand-icons";
import { Preview, type PreviewHandle } from "./Inspector";
import { Kbd, Pressable, ScrollArea, Segmented, StaticGlyph, StatusPill, Swap } from "./micro";
import { useSprings } from "./physics";
import type { OnePage } from "./useOnePage";

/**
 * Centre module in Studio: the old /icon/… page, opened in place. A large stage for the selected
 * icon, its generated code, and a filmstrip of neighbours so tuning never needs a trip back.
 */
export function Stage({ g, s, icon }: { g: Gallery; s: OnePage; icon: IconMetadata }) {
  const preview = useRef<PreviewHandle>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [zoom, setZoom] = useState(176);
  const [plain, setPlain] = useState(false);
  const [syntax, setSyntax] = useState<"motion" | "framer-motion">("motion");
  const [hoverPart, setHoverPart] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { band, glide, reduced } = useSprings();
  const variant = g.variant;
  const { stroke, color, size } = s.appearance;
  const spec = s.specOf(icon.id, variant);
  const status = s.statusOf(icon.id, variant);
  const data = icon.variants[variant];
  const lined = icon.variants.Lined?.pathCount ?? 0;
  const filled = icon.variants.Filled?.pathCount ?? 0;

  useEffect(() => {
    const replay = () => preview.current?.replay();
    window.addEventListener("op:replay", replay);
    return () => window.removeEventListener("op:replay", replay);
  }, []);
  const copyTimer = useRef<number>();
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);
  useEffect(() => setCopied(false), [icon.id, variant, spec]);

  const code = useMemo(
    () => (spec && data ? generateSpecComponent(icon, variant, spec, { size, strokeWidth: variant === "Lined" ? stroke : undefined, color, syntax }) : ""),
    [icon, variant, spec, data, size, stroke, color, syntax]
  );
  const copy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      s.toast("Component copied");
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      s.toast("Clipboard unavailable", "warn");
    }
  };

  // Filmstrip: the whole working list, drawn as plain SVG. Nothing is added or removed as you step,
  // so the strip only ever scrolls; it never shifts under the selection.
  const at = s.list.findIndex((i) => i.id === icon.id);
  const stripReady = useRef(false);
  useEffect(() => {
    // Scroll the strip itself, not scrollIntoView, which would also nudge any clipped ancestor mid-transition.
    const el = strip.current;
    const current = el?.querySelector<HTMLElement>('[aria-current="true"]');
    if (el && current) {
      const box = el.getBoundingClientRect();
      const item = current.getBoundingClientRect();
      el.scrollTo({ left: el.scrollLeft + (item.left - box.left) - (box.width - item.width) / 2, behavior: reduced || !stripReady.current ? "auto" : "smooth" });
    }
    stripReady.current = true;
  }, [icon.id, reduced]);
  const otherStyle = variant === "Lined" ? "Filled" : "Lined";
  const otherCount = variant === "Lined" ? filled : lined;
  const parityNote = icon.variants.Lined && icon.variants.Filled && lined !== filled ? `${otherStyle} has ${otherCount}, so each style is tuned separately` : "";

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Pressable iconOnly tone="outline" aria-label="Back to Library" onClick={() => s.setView("library")}><Icon.back size={15} /></Pressable>
          <div className="min-w-0">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.h1 key={icon.id} className="truncate text-base font-semibold tracking-tight"
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }} transition={glide}>
                {icon.name}
              </motion.h1>
            </AnimatePresence>
            <p className="truncate text-xs text-fg-muted" title={parityNote || undefined}>{icon.category}<span className="mx-1.5 text-fg-subtle">/</span>{data?.pathCount ?? 0} paths{parityNote && <span className="text-fg-subtle"> · {parityNote}</span>}</p>
          </div>
          {status && <span className="hidden sm:block"><StatusPill status={status} /></span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented label="Icon style" value={variant} onChange={g.setVariant}
            options={(["Lined", "Filled"] as const).map((v) => ({ value: v, label: v, disabled: !icon.variants[v] }))} />
          <Segmented label="Stage view" value={tab} onChange={setTab} options={[{ value: "preview", label: "Preview" }, { value: "code", label: "Code", icon: Icon.code }]} />
          <Pressable tone="primary" onClick={copy} disabled={!code}>
            <Swap id={copied ? "done" : "copy"}>{copied ? <Icon.check size={15} /> : <Icon.copy size={15} />}</Swap>
            {/* Both labels share one grid cell, so the button keeps its width and the header does not shift. */}
            <span className="hidden sm:inline-grid"><span className={cn("col-start-1 row-start-1", copied && "invisible")}>Copy component</span><span className={cn("col-start-1 row-start-1 text-left", !copied && "invisible")}>Copied</span></span>
          </Pressable>
        </div>
      </div>

      {/* Stage */}
      <div className="relative min-h-0 flex-1">
        <AnimatePresence mode="popLayout" initial={false}>
          {!spec || !data ? (
            <motion.p key="none" className="p-6 text-sm text-fg-muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>No {variant} motion for this icon yet.</motion.p>
          ) : tab === "preview" ? (
            <motion.div key="preview" className="absolute inset-0 flex flex-col gap-3 overflow-y-auto p-4"
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={band}>
              <Preview ref={preview} icon={icon} variant={variant} spec={spec} size={zoom} stroke={stroke} color={color} paused={g.paused}
                highlight={hoverPart} showOrigin={hoverPart !== null} plain={plain} className="min-h-[300px] flex-1">
                <div className="absolute left-2 top-2 flex items-center gap-1.5">
                  <Pressable iconOnly size="sm" tone="outline" className="rounded-lg" aria-label="Previous icon (K)" onClick={() => s.step(-1)}><Icon.chevronLeft size={14} /></Pressable>
                  <Pressable iconOnly size="sm" tone="outline" className="rounded-lg" aria-label="Next icon (J)" onClick={() => s.step(1)}><Icon.chevronRight size={14} /></Pressable>
                  <span className="ml-1 hidden font-mono text-[10px] tabular-nums text-fg-muted sm:inline">{at + 1} / {s.list.length}</span>
                </div>
                <div className="absolute right-2 top-2 flex items-center gap-1.5">
                  <Pressable size="sm" tone="outline" className="rounded-lg" onClick={() => preview.current?.replay()}><Icon.replay size={13} />Replay<Kbd>Space</Kbd></Pressable>
                </div>
                <div className="absolute inset-x-2 bottom-2 flex flex-wrap items-end gap-1.5">
                  {spec.parts.map((part) => (
                    <span key={part.id} tabIndex={0} onMouseEnter={() => setHoverPart(part.id)} onMouseLeave={() => setHoverPart(null)} onFocus={() => setHoverPart(part.id)} onBlur={() => setHoverPart(null)}
                      className={cn("cursor-default rounded-lg border bg-raised px-2 py-1 text-[11px] text-fg shadow-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                        hoverPart === part.id ? "border-line-selected" : "border-line-control")}>
                      {part.label} <span className="text-fg-subtle">{RECIPES[part.recipe].label}</span>
                    </span>
                  ))}
                  <span className="ml-auto text-[11px] text-fg-muted">
                    {spec.trigger === "hover" ? "Hover to play" : spec.trigger === "click" ? "Click to play" : `Plays on ${spec.trigger}`} · hover a part to see its pivot
                  </span>
                </div>
              </Preview>
              <div className="grid shrink-0 gap-x-6 gap-y-3 rounded-2xl border border-line px-4 py-3.5 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_auto_auto] xl:items-center">
                <Slider label="Stage zoom" value={zoom} min={64} max={280} step={4} onChange={setZoom} format={(v) => `${v} px`} />
                {variant === "Lined" ? <Slider label="Stroke" value={stroke} min={0.75} max={3} step={0.25} onChange={(v) => s.setAppearance({ stroke: v })} format={(v) => `${v} px`} /> : <div aria-hidden className="hidden sm:block" />}
                <div className="flex items-center gap-1" role="radiogroup" aria-label="Preview color">
                  {COLORS.map((item) => (
                    <button key={item.value} type="button" role="radio" aria-checked={color === item.value} aria-label={item.label} title={item.label} onClick={() => s.setAppearance({ color: item.value })}
                      className="group relative flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                      {color === item.value && <motion.span layoutId="op-stage-swatch" transition={band} className="absolute inset-0 rounded-full border-2 border-accent" />}
                      <span className="op-swatch h-5 w-5 rounded-full border border-line" style={{ background: item.swatch }} />
                    </button>
                  ))}
                </div>
                <Segmented size="sm" label="Canvas background" value={plain ? "plain" : "dots"} onChange={(v) => setPlain(v === "plain")} options={[{ value: "dots", label: "Dots" }, { value: "plain", label: "Plain" }]} />
              </div>
            </motion.div>
          ) : (
            <motion.div key="code" className="absolute inset-0 flex flex-col gap-3 p-4"
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={band}>
              <div className="flex items-center justify-between gap-3">
                <Segmented size="sm" label="Target package" value={syntax} onChange={setSyntax} options={[{ value: "motion", label: "motion/react" }, { value: "framer-motion", label: "framer-motion" }]} />
                <span className="font-mono text-[10px] text-fg-muted">{code.split("\n").length} lines</span>
              </div>
              <pre tabIndex={0} aria-label="Generated React component" className="min-h-0 flex-1 overflow-auto rounded-2xl border border-line bg-tile p-4 font-mono text-xs leading-relaxed text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">{code}</pre>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Filmstrip */}
      <ScrollArea ref={strip} axis="x" className="op-no-scrollbar shrink-0 border-t border-line" contentClassName="flex w-max gap-1.5 px-4 py-3" aria-label="Neighbouring icons">
        {s.list.map((item) => {
          const active = item.id === icon.id;
          const itemData = item.variants[variant];
          return (
            <button key={item.id} type="button" aria-label={item.name} aria-current={active ? "true" : undefined} title={item.name} onClick={() => s.setActiveId(item.id)}
              className={cn("op-strip-item group relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                active ? "border-transparent bg-accent-subtle text-fg-accent" : "border-line text-fg-muted hover:border-line-hover hover:text-fg")}>
              {active && <motion.span layoutId="op-strip" transition={glide} style={{ borderRadius: 12 }} className="absolute inset-0 ring-2 ring-inset ring-accent" />}
              <span className="op-strip-glyph relative inline-flex">{itemData && <StaticGlyph paths={itemData.paths} viewBox={itemData.viewBox} size={22} />}</span>
            </button>
          );
        })}
      </ScrollArea>
    </div>
  );
}
