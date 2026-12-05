"use client";

import { AnimatePresence, motion } from "motion/react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { COLORS } from "@/components/gallery/modules";
import type { Gallery } from "@/components/gallery/useGallery";
import { Slider } from "@/components/ui/Controls";
import { generateSpecComponent } from "@/lib/codegen/spec";
import { friendlyLabel, ownsAlone, partOfPath, splitStroke } from "@/lib/motion/edit";
import { RECIPES } from "@/lib/motion/recipes";
import type { Point } from "@/lib/motion/types";
import type { IconMetadata } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { Icon } from "@/components/ui/brand-icons";
import { Preview, type PreviewHandle } from "./Inspector";
import { IconTray } from "./IconTray";
import { InspectLayer } from "./InspectLayer";
import { Kbd, Pressable, Segmented, StatusPill, Swap } from "./micro";
import { useSprings } from "./physics";
import type { OnePage } from "./useOnePage";

/** Studio centre module: a large stage, generated code and a pull-up tray of neighbours. */
export function Stage({ g, s, icon }: { g: Gallery; s: OnePage; icon: IconMetadata }) {
  const preview = useRef<PreviewHandle>(null);
  const root = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [zoom, setZoom] = useState(176);
  const [plain, setPlain] = useState(false);
  const [syntax, setSyntax] = useState<"motion" | "framer-motion">("motion");
  const [copied, setCopied] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const { band, glide, reduced } = useSprings();
  const variant = g.variant;
  const { stroke, color, size } = s.appearance;
  const spec = s.specOf(icon.id, variant);
  const status = s.statusOf(icon.id, variant);
  const data = icon.variants[variant];
  const lined = icon.variants.Lined?.pathCount ?? 0;
  const filled = icon.variants.Filled?.pathCount ?? 0;
  const inspecting = s.inspecting && tab === "preview";
  const part = spec?.parts.find((p) => p.id === s.partId) ?? spec?.parts[0] ?? null;
  const hoverPart = s.partHover;
  const pickedPath = data?.paths.find((p) => p.id === picked) ?? null;
  const pickedPart = spec && pickedPath ? partOfPath(spec, pickedPath.id) : null;
  // Plain words for what the picked stroke does now: on its own, as part of a group, or not at all.
  const pickedSummary = !pickedPath ? "" : ownsAlone(pickedPart, pickedPath.id) ? " animates on its own · tune it in the panel"
    : pickedPart ? (pickedPart.pathIds === "*" ? " moves together with the whole icon" : ` moves together with ${friendlyLabel(pickedPart.label)}`)
    : " doesn't move yet";

  useEffect(() => {
    const replay = () => preview.current?.replay();
    window.addEventListener("op:replay", replay);
    return () => window.removeEventListener("op:replay", replay);
  }, []);
  useEffect(() => setPicked(null), [icon.id, variant, s.inspecting]);

  // I toggles the inspect cursor; Escape leaves it before the app-wide Escape (back to Library) sees it.
  const { setInspecting } = s;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.key === "Escape" && s.inspecting) { e.stopPropagation(); setInspecting(false); return; }
      if (e.metaKey || e.ctrlKey || e.altKey || el?.closest("input, textarea, select, [role=combobox], [role=listbox], [contenteditable]")) return;
      if (e.key.toLowerCase() === "i") { e.preventDefault(); setTab("preview"); setInspecting(!s.inspecting); }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [s.inspecting, setInspecting]);

  const pick = (path: { id: string }) => {
    setPicked(path.id);
    const owner = spec ? partOfPath(spec, path.id) : null;
    if (owner) s.setPartId(owner.id);
  };
  const separate = () => {
    if (!spec || !pickedPath) return;
    const next = splitStroke(spec, pickedPath, variant === "Lined");
    s.editSpec(next.spec);
    s.setPartId(next.partId);
    s.toast(`${friendlyLabel(pickedPath.label)} now animates separately`);
  };
  const moveOrigin = (origin: Point) => {
    if (!spec || !part) return;
    s.editSpec({ ...spec, parts: spec.parts.map((p) => (p.id === part.id ? { ...p, origin } : p)) });
  };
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

  const at = s.list.findIndex((i) => i.id === icon.id);
  const otherStyle = variant === "Lined" ? "Filled" : "Lined";
  const otherCount = variant === "Lined" ? filled : lined;
  const parityNote = icon.variants.Lined && icon.variants.Filled && lined !== filled ? `${otherStyle} has ${otherCount}, so each style is tuned separately` : "";

  return (
    // overflow-clip, not hidden: the docked tray's sheet reaches below the edge, and a hidden box can still be scrolled by focus.
    <div ref={root} className="relative isolate flex h-full min-h-0 flex-col overflow-clip">
      {/* Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Pressable iconOnly tone="outline" aria-label="Back to Library" onClick={() => s.setView("library")}><Icon.back size={15} /></Pressable>
          <div className="min-w-0">
            {/* The status pill sits on the name's line and slides along as names change length. */}
            <div className="flex min-w-0 items-center gap-2">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.h1 key={icon.id} className="truncate text-base font-semibold tracking-tight"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }} transition={glide}>
                  {icon.name}
                </motion.h1>
              </AnimatePresence>
              {status && <motion.span layout="position" transition={glide} className="shrink-0"><StatusPill status={status} /></motion.span>}
            </div>
            <p className="truncate text-xs text-fg-muted" title={parityNote || undefined}>{icon.category}<span className="mx-1.5 text-fg-subtle">/</span>{data?.pathCount ?? 0} paths{parityNote && <span className="text-fg-subtle"> · {parityNote}</span>}</p>
          </div>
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
                highlight={hoverPart ?? (inspecting ? part?.id ?? null : null)} showOrigin={!inspecting && hoverPart !== null} hoverPlay={!inspecting}
                plain={plain} className={cn("min-h-[300px] flex-1 transition-[box-shadow] duration-200", inspecting && "ring-2 ring-inset ring-accent/40")}>
                {inspecting && (
                  <InspectLayer paths={data.paths} viewBox={data.viewBox ?? "0 0 24 24"} size={zoom} lined={variant === "Lined"} strokeWidth={variant === "Lined" ? stroke : undefined}
                    part={part} picked={picked} onPick={pick} onOrigin={moveOrigin} />
                )}
                <div className="absolute left-2 top-2 flex items-center gap-1.5">
                  <Pressable iconOnly size="sm" tone="outline" className="rounded-lg" aria-label="Previous icon (K)" onClick={() => s.step(-1)}><Icon.chevronLeft size={14} /></Pressable>
                  <Pressable iconOnly size="sm" tone="outline" className="rounded-lg" aria-label="Next icon (J)" onClick={() => s.step(1)}><Icon.chevronRight size={14} /></Pressable>
                  <span className="ml-1 hidden font-mono text-[10px] tabular-nums text-fg-muted sm:inline">{at + 1} / {s.list.length}</span>
                </div>
                <div className="absolute right-2 top-2 flex items-center gap-1.5">
                  <Pressable size="sm" tone="outline" className="rounded-lg" onClick={() => preview.current?.replay()}><Icon.replay size={13} />Replay<Kbd>Space</Kbd></Pressable>
                </div>
                <div className="pointer-events-none absolute inset-x-2 bottom-2 flex flex-col gap-2">
                  <AnimatePresence initial={false}>
                    {inspecting && pickedPath && (
                      <motion.div key={pickedPath.id} className="pointer-events-auto flex max-w-full items-center gap-2 self-center rounded-xl border border-line-control bg-app py-1 pl-3 pr-1 text-xs shadow-raised"
                        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={band}>
                        <span className="h-2 w-2 shrink-0 rounded-full bg-accent" />
                        <span className="min-w-0 truncate">
                          <span className="font-medium">{friendlyLabel(pickedPath.label)}</span>
                          <span className="text-fg-muted">{pickedSummary}</span>
                        </span>
                        {!ownsAlone(pickedPart, pickedPath.id) && (
                          <Pressable size="sm" tone="primary" className="h-7 rounded-lg px-2.5" onClick={separate}><Icon.motion size={13} />{pickedPart ? "Animate separately" : "Animate it"}</Pressable>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <div className="flex items-end gap-1.5">
                    {part && (
                      <span className="rounded-lg border border-line-control bg-raised px-2 py-1 text-[11px] text-fg shadow-xs">
                        {friendlyLabel(part.label)} <span className="text-fg-subtle">{RECIPES[part.recipe].label}</span>
                      </span>
                    )}
                    <span className="ml-auto text-right text-[11px] text-fg-muted">
                      {inspecting ? "Click a stroke to tune it · drag the dot to move its pivot"
                        : `${spec.trigger === "hover" ? "Hover to play" : spec.trigger === "click" ? "Click to play" : `Plays on ${spec.trigger}`} · Customize Motion to pick a stroke`}
                    </span>
                  </div>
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

      {/* Neighbours row; pull its grabber up for every icon in the working list. */}
      <IconTray list={s.list} activeId={icon.id} variant={variant} onSelect={s.setActiveId} container={root} />
    </div>
  );
}
