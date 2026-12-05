"use client";

import { AnimatePresence, animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls } from "motion/react";
import React, { memo, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { IconMetadata, IconVariant } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { ScrollArea, StaticGlyph } from "./micro";
import { rubberClamp, useSprings } from "./physics";

// Collapsed, the tray is one row of tiles under a grabber; it never scrolls sideways.
const TILE = 48;
const GAP = 6;
const PAD_X = 16;
const GRAB = 22;
const PEEK = GRAB + TILE + 12;
// The sheet runs this far past the bottom edge, so an overshooting spring never shows a gap under it.
const OVER = 48;
// A flick faster than this (px/s) decides open or closed regardless of where the sheet is.
const FLICK = 500;

const tileClass = (active: boolean) =>
  cn("op-strip-item group relative flex h-12 shrink-0 items-center justify-center rounded-xl border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
    active ? "border-transparent bg-accent-subtle text-fg-accent" : "border-line text-fg-muted hover:border-line-hover hover:text-fg");

/**
 * Studio icon picker: a row of neighbours that fits the width, and a grabber that pulls the tray
 * up into a sheet holding the whole working list. Sits at the bottom of a `relative` container.
 */
export function IconTray({ list, activeId, variant, onSelect, container }: {
  list: IconMetadata[];
  activeId: string;
  variant: IconVariant;
  onSelect: (id: string) => void;
  container: RefObject<HTMLElement>;
}) {
  const { band, settle, glide } = useSprings();
  const gridId = useId();
  const grab = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLElement>(null);
  const grid = useRef<HTMLDivElement>(null);

  // Container size decides how many tiles fit in the row and how tall the open sheet is.
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = container.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setBox({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [container]);
  const openH = Math.max(PEEK + 160, Math.round(box.h * 0.82));
  const closedY = openH - PEEK;
  const closedRef = useRef(closedY);
  closedRef.current = closedY;

  const [open, setOpen] = useState(false);
  const [gridOn, setGridOn] = useState(false);
  const y = useMotionValue(closedY);
  const run = useRef<AnimationPlaybackControls>();
  const dragging = useRef(false);
  const panned = useRef(false);
  const startY = useRef(0);

  // Keep a closed tray docked when the container resizes.
  useEffect(() => {
    if (!open && !dragging.current) { run.current?.stop(); y.set(closedY); }
  }, [closedY, open, y]);

  const progress = useTransform(y, (v) => (closedRef.current > 0 ? 1 - Math.min(1, Math.max(0, v / closedRef.current)) : 0));
  const peekOpacity = useTransform(progress, [0, 0.3], [1, 0]);
  const gridOpacity = useTransform(progress, [0.2, 0.6], [0, 1]);
  const backdrop = useTransform(progress, [0, 1], [0, 0.28]);
  const shadow = useTransform(progress, (p) => `0 -12px 32px rgba(0,0,0,${(0.16 * p).toFixed(3)})`);

  const go = useCallback((next: boolean, velocity = 0) => {
    setOpen(next);
    if (next) setGridOn(true);
    run.current?.stop();
    // Opening is a transform, so it may overshoot a touch; closing settles without passing the dock.
    run.current = animate(y, next ? 0 : closedRef.current, { ...(next ? band : settle), velocity, onComplete: () => { if (!next) setGridOn(false); } });
    if (!next && sheet.current?.contains(document.activeElement) && document.activeElement !== grab.current) grab.current?.focus({ preventScroll: true });
  }, [y, band, settle]);

  // Escape collapses the tray before the app-wide Escape (back to Library) sees it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); go(false); } };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [open, go]);

  // When the grid appears, centre the current icon in it; once open, put focus on it.
  useLayoutEffect(() => {
    if (!gridOn) return;
    const el = grid.current;
    const current = el?.querySelector<HTMLElement>('[aria-current="true"]');
    if (el && current) {
      const a = el.getBoundingClientRect();
      const b = current.getBoundingClientRect();
      el.scrollTop += b.top - a.top - (a.height - b.height) / 2;
    }
  }, [gridOn]);
  useEffect(() => {
    if (open) grid.current?.querySelector<HTMLElement>('[aria-current="true"]')?.focus({ preventScroll: true });
  }, [open]);

  const at = list.findIndex((i) => i.id === activeId);
  const cap = Math.max(1, Math.floor((box.w - PAD_X * 2 + GAP) / (TILE + GAP)));
  const first = Math.min(Math.max(0, at - Math.floor(cap / 2)), Math.max(0, list.length - cap));
  const peek = list.slice(first, first + cap);

  const pick = (id: string) => { onSelect(id); go(false); };

  return (
    <>
      {/* Holds the docked row's space in the column; the sheet itself floats over the stage. */}
      <div aria-hidden className="shrink-0" style={{ height: PEEK }} />

      <motion.div aria-hidden className="absolute inset-0 z-20 bg-black" style={{ opacity: backdrop, pointerEvents: open ? "auto" : "none" }} onClick={() => go(false)} />

      <motion.section ref={sheet} aria-label="Icon picker"
        className="absolute inset-x-0 z-30 flex flex-col rounded-t-[18px] border-t border-line bg-app"
        style={{ height: openH + OVER, bottom: -OVER, paddingBottom: OVER, y, boxShadow: shadow }}>
        <motion.button ref={grab} type="button" aria-expanded={open} aria-controls={gridId}
          aria-label={open ? "Collapse icon picker" : "Show all icons"} title={open ? "Drag down or click to collapse" : "Drag up or click to see all icons"}
          className="group flex w-full shrink-0 cursor-grab touch-none items-center justify-center rounded-t-[18px] focus-visible:outline-none active:cursor-grabbing"
          style={{ height: GRAB }}
          onPanStart={() => { run.current?.stop(); dragging.current = true; panned.current = true; startY.current = y.get(); setGridOn(true); }}
          onPan={(_, info) => y.set(rubberClamp(startY.current + info.offset.y, 0, closedRef.current))}
          onPanEnd={(_, info) => {
            dragging.current = false;
            const v = info.velocity.y;
            go(v < -FLICK ? true : v > FLICK ? false : y.get() < closedRef.current / 2, v);
            // The click that follows a drag's pointerup should not toggle the tray again.
            window.setTimeout(() => { panned.current = false; });
          }}
          onClick={() => { if (!panned.current) go(!open); }}>
          <span className="h-1 w-10 rounded-full bg-line-hover transition-[background-color,width] duration-150 group-hover:w-12 group-hover:bg-fg-subtle group-focus-visible:ring-2 group-focus-visible:ring-accent group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-app" />
        </motion.button>

        <div className="relative min-h-0 flex-1">
          <motion.div style={{ opacity: peekOpacity }} aria-hidden={open || undefined} aria-label="Neighbouring icons" role="group"
            className={cn("absolute inset-x-0 top-0 flex gap-1.5 px-4", peek.length === cap && "justify-between", open && "pointer-events-none")}>
            <PeekRow items={peek} activeId={activeId} variant={variant} hidden={open} glide={glide} onPick={onSelect} />
          </motion.div>

          {gridOn && (
            <motion.div style={{ opacity: gridOpacity }} className={cn("absolute inset-0 flex flex-col", !open && "pointer-events-none")}>
              <div className="flex shrink-0 items-center justify-between px-4 pb-2 pt-0.5">
                <span className="text-[13px] font-medium">All icons</span>
                <span className="font-mono text-[10px] tabular-nums text-fg-muted">{at + 1} / {list.length}</span>
              </div>
              <ScrollArea ref={grid} id={gridId} aria-label="All icons" className="min-h-0 flex-1"
                contentClassName="grid grid-cols-[repeat(auto-fill,minmax(48px,1fr))] gap-1.5 px-4 pb-4">
                {list.map((item) => {
                  const active = item.id === activeId;
                  const data = item.variants[variant];
                  return (
                    <button key={item.id} type="button" aria-label={item.name} aria-current={active ? "true" : undefined} title={item.name}
                      tabIndex={open ? 0 : -1} onClick={() => pick(item.id)} className={cn(tileClass(active), "w-full")}>
                      {active && <span className="absolute inset-0 rounded-xl ring-2 ring-inset ring-accent" />}
                      <span className="op-strip-glyph relative inline-flex">{data && <StaticGlyph paths={data.paths} viewBox={data.viewBox} size={22} />}</span>
                    </button>
                  );
                })}
              </ScrollArea>
            </motion.div>
          )}
        </div>
      </motion.section>
    </>
  );
}

/** The docked row: tiles slide along as the current icon moves, and the selection ring glides between them. */
const PeekRow = memo(function PeekRow({ items, activeId, variant, hidden, glide, onPick }: {
  items: IconMetadata[];
  activeId: string;
  variant: IconVariant;
  hidden: boolean;
  glide: ReturnType<typeof useSprings>["glide"];
  onPick: (id: string) => void;
}) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {items.map((item) => {
        const active = item.id === activeId;
        const data = item.variants[variant];
        return (
          <motion.button key={item.id} layout="position" transition={glide} type="button" aria-label={item.name} aria-current={active ? "true" : undefined} title={item.name}
            tabIndex={hidden ? -1 : 0} onClick={() => onPick(item.id)} className={cn(tileClass(active), "w-12")}
            initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }}>
            {active && <motion.span layoutId="op-tray-ring" transition={glide} style={{ borderRadius: 12 }} className="absolute inset-0 ring-2 ring-inset ring-accent" />}
            <span className="op-strip-glyph relative inline-flex">{data && <StaticGlyph paths={data.paths} viewBox={data.viewBox} size={22} />}</span>
          </motion.button>
        );
      })}
    </AnimatePresence>
  );
});
