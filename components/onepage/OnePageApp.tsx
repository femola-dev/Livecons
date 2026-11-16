"use client";

import { AnimatePresence, motion, useDragControls } from "motion/react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import type { Gallery } from "@/components/gallery/useGallery";
import { useTheme } from "@/components/ui/Theme";
import { cn } from "@/lib/utils/cn";
import { Icon, type IconType } from "@/components/ui/brand-icons";
import { ImportCentre, ImportInspector, ImportRail, useImportHandoff } from "./Import";
import { CustomizeInspector, EmptyInspector, TuneInspector } from "./Inspector";
import { LibraryView, Rail } from "./Library";
import { Kbd, Pressable, Segmented, Swap, Toasts } from "./micro";
import { rubberClamp, useSprings } from "./physics";
import { Stage } from "./Stage";
import { useImportDraft } from "./useImportDraft";
import { INSPECTOR_MAX, INSPECTOR_MIN, VIEW_ORDER, useOnePage, type OnePage, type View } from "./useOnePage";

const GAP = 12;
const RAIL_WIDTH = 204;

const VIEWS = [
  { value: "library" as const, label: "Library", icon: Icon.library, title: "Browse and customize (1)" },
  { value: "studio" as const, label: "Studio", icon: Icon.studio, title: "Tune one icon’s motion (2)" },
  { value: "review" as const, label: "Review", icon: Icon.review, title: "Approve motion across the pack (3)" },
  { value: "import" as const, label: "Import", icon: Icon.importIcons, title: "Import SVG icon packs (4)" },
];

/* ================================================================== Settings popover */

function Switch({ checked, onChange, label, icon: RowIcon }: { checked: boolean; onChange: (v: boolean) => void; label: string; icon: IconType }) {
  const { band } = useSprings();
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
      className="flex min-h-11 w-full items-center gap-3 rounded-[10px] px-2 text-left text-[13px] transition-colors duration-150 hover:bg-tile focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
      <RowIcon size={15} className="text-fg-muted" />
      <span className="flex-1">{label}</span>
      <span className={cn("flex h-[22px] w-[38px] items-center rounded-full p-0.5 transition-colors duration-200", checked ? "justify-end bg-accent" : "justify-start bg-line-hover")}>
        <motion.span layout transition={band} className="h-[18px] w-[18px] rounded-full bg-white shadow-thumb" />
      </span>
    </button>
  );
}

function SettingsMenu({ s }: { s: OnePage }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const { band, reduced } = useSprings();
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey, true);
    return () => { document.removeEventListener("pointerdown", onPointer); document.removeEventListener("keydown", onKey, true); };
  }, [open]);
  return (
    <div ref={root} className="relative">
      <Pressable iconOnly aria-label="Workspace setup" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={open ? "bg-track text-fg" : undefined}>
        <motion.span className="inline-flex" animate={{ rotate: open ? 90 : 0 }} transition={band}><Icon.settings size={17} /></motion.span>
      </Pressable>
      <AnimatePresence>
        {open && (
          <motion.div initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.86, y: -10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: -6 }} transition={band}
            style={{ transformOrigin: "top right" }} className="absolute right-0 top-12 z-[60] lc-menu-surface w-[272px] p-2.5">
            <p className="px-2 pb-1.5 pt-1 text-[13px] font-semibold">Make room for your flow</p>
            <Switch label="Category rail" icon={Icon.railToggle} checked={s.prefs.rail} onChange={(rail) => s.setPrefs((p) => ({ ...p, rail }))} />
            <Switch label="Inspector" icon={Icon.inspectorToggle} checked={s.prefs.inspector} onChange={(inspector) => s.setPrefs((p) => ({ ...p, inspector }))} />
            <Switch label="Compact grid" icon={Icon.gridCompact} checked={s.prefs.compact} onChange={(compact) => s.setPrefs((p) => ({ ...p, compact }))} />
            <div className="mt-2 space-y-2 border-t border-line px-2 pb-1 pt-3 text-[11px] text-fg-muted">
              <div className="flex items-center justify-between"><span>Search</span><span className="flex gap-1"><Kbd>⌘K</Kbd><Kbd>/</Kbd></span></div>
              <div className="flex items-center justify-between"><span>Switch view</span><span className="flex gap-1"><Kbd>1</Kbd><Kbd>2</Kbd><Kbd>3</Kbd><Kbd>4</Kbd></span></div>
              <div className="flex items-center justify-between"><span>Step · save · open</span><span className="flex gap-1"><Kbd>J</Kbd><Kbd>K</Kbd><Kbd>S</Kbd><Kbd>↵</Kbd></span></div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ================================================================== Docks */

const INSTANT = { duration: 0 };

/**
 * A slot that makes room for a docked panel. Its width is real layout, so it moves on `settle`
 * (no overshoot): the centre surface is pushed to its new width once and stays there.
 * The rubber-band feel comes from the panel inside, which slides in on a transform.
 */
function Slot({ open, width, live, className, children }: { open: boolean; width: number; live: boolean; className?: string; children: React.ReactNode }) {
  const { settle } = useSprings();
  return (
    <motion.div className={cn("relative shrink-0", className)} initial={false} animate={{ width: open ? width : 0 }} transition={live ? settle : INSTANT}>
      {children}
    </motion.div>
  );
}

/** Desktop inspector: docked on the right, resizable. Dragging past either limit stretches, then snaps back. */
function InspectorDock({ open, live, s, children }: { open: boolean; live: boolean; s: OnePage; children: React.ReactNode }) {
  const [dragWidth, setDragWidth] = useState<number | null>(null);
  const [releasing, setReleasing] = useState(false);
  const drag = useRef<{ x: number; width: number; raw: number } | null>(null);
  const releaseTimer = useRef<number>();
  const { band, settle, reduced } = useSprings();
  const width = dragWidth ?? s.prefs.inspectorWidth;
  useEffect(() => () => window.clearTimeout(releaseTimer.current), []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic pointers cannot be captured */ }
    drag.current = { x: e.clientX, width: s.prefs.inspectorWidth, raw: s.prefs.inspectorWidth };
    setDragWidth(s.prefs.inspectorWidth);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    drag.current.raw = drag.current.width - (e.clientX - drag.current.x);
    setDragWidth(rubberClamp(drag.current.raw, INSPECTOR_MIN, INSPECTOR_MAX, 0.15));
  };
  const onPointerUp = () => {
    if (!drag.current) return;
    const next = Math.round(Math.min(INSPECTOR_MAX, Math.max(INSPECTOR_MIN, drag.current.raw)));
    drag.current = null;
    setDragWidth(null);
    // Letting go of a stretched edge is the one place a width springs back like rubber.
    setReleasing(true);
    window.clearTimeout(releaseTimer.current);
    releaseTimer.current = window.setTimeout(() => setReleasing(false), 700);
    s.setPrefs((p) => ({ ...p, inspectorWidth: next }));
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const delta = e.key === "ArrowLeft" ? 16 : e.key === "ArrowRight" ? -16 : 0;
    if (!delta) return;
    e.preventDefault();
    s.setPrefs((p) => ({ ...p, inspectorWidth: Math.min(INSPECTOR_MAX, Math.max(INSPECTOR_MIN, p.inspectorWidth + delta)) }));
  };
  const widthSpring = !live || dragWidth !== null ? INSTANT : releasing ? band : settle;

  return (
    <motion.div className="relative hidden shrink-0 lg:block" initial={false} animate={{ width: open ? width + GAP : 0 }} transition={widthSpring}>
      <AnimatePresence initial={false}>
        {open && (
          <motion.aside key="inspector" id="op-inspector" aria-label="Inspector" className="op-surface absolute inset-y-0 right-0 overflow-hidden"
            initial={reduced ? { opacity: 0, width } : { x: 48, opacity: 0, width }} animate={{ x: 0, opacity: 1, width }} exit={reduced ? { opacity: 0 } : { x: 32, opacity: 0 }}
            transition={{ default: band, width: widthSpring, opacity: { duration: reduced ? 0 : 0.18 } }}>
            <div role="separator" aria-orientation="vertical" aria-label="Resize inspector" aria-valuemin={INSPECTOR_MIN} aria-valuemax={INSPECTOR_MAX} aria-valuenow={Math.round(width)} tabIndex={0}
              onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onKeyDown={onKeyDown}
              className="group absolute inset-y-0 left-0 z-20 flex w-3 cursor-col-resize touch-none items-center justify-center focus-visible:outline-none">
              <span className={cn("h-10 w-1 rounded-full transition-[height,background-color] duration-200 group-hover:h-16 group-hover:bg-accent group-focus-visible:h-16 group-focus-visible:bg-accent", dragWidth !== null ? "h-16 bg-accent" : "bg-transparent")} />
            </div>
            {children}
          </motion.aside>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/** Small screens: the same inspector as a bottom sheet. Pull the handle down to dismiss; it resists, then lets go. */
function InspectorSheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  const controls = useDragControls();
  const sheet = useRef<HTMLElement>(null);
  const { band, settle, reduced } = useSprings();
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    sheet.current?.querySelector<HTMLElement>(".op-close-inspector")?.focus({ preventScroll: true });
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const items = Array.from(sheet.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input, select, a[href], [tabindex="0"]') ?? []).filter((el) => el.getClientRects().length);
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", trap);
    return () => { document.removeEventListener("keydown", trap); if (previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, [open]);
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.button key="backdrop" type="button" tabIndex={-1} aria-label="Close inspector" onClick={onClose}
            className="fixed inset-0 z-[72] bg-black/40 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.2 }} />
          <motion.aside key="sheet" ref={sheet} role="dialog" aria-modal aria-label="Inspector"
            className="op-surface fixed inset-x-2 bottom-2 top-[11dvh] z-[74] flex flex-col overflow-hidden lg:hidden"
            initial={reduced ? { opacity: 0 } : { y: "104%" }} animate={{ y: 0, opacity: 1 }} exit={reduced ? { opacity: 0 } : { y: "104%" }} transition={open ? band : settle}
            drag="y" dragControls={controls} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0.05, bottom: 0.7 }}
            onDragEnd={(_, info) => { if (info.offset.y > 130 || info.velocity.y > 650) onClose(); }}>
            <div onPointerDown={(e) => controls.start(e)} className="flex h-8 shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing" aria-hidden>
              <span className="h-1 w-10 rounded-full bg-line-hover" />
            </div>
            <div className="min-h-0 flex-1">{children}</div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

/* ================================================================== App */

/** Viewport width, or null before the first client render. */
function useViewportWidth() {
  const [width, setWidth] = useState<number | null>(null);
  useEffect(() => {
    const sync = () => setWidth(window.innerWidth);
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);
  return width;
}

/** False until a frame after stored preferences have been applied, so the first layout appears in place instead of animating to it. */
function useLive(ready: boolean) {
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const frame = requestAnimationFrame(() => setLive(true));
    return () => cancelAnimationFrame(frame);
  }, [ready]);
  return live;
}

const pane = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 44 }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: dir * -44 }),
};
const paneReduced = { enter: { opacity: 0 }, center: { opacity: 1 }, exit: { opacity: 0 } };

/**
 * UI 15 — the one-page studio. Library, Studio, Review and Import are views of one workspace:
 * the same three floating surfaces (rail, centre, inspector) swap modules in place, so nothing
 * navigates and the selected icon, filters and unsaved motion edits follow you everywhere.
 *
 * Stability rules this shell enforces:
 * - Picking an icon opens the existing inspector dock on desktop or sheet on small screens.
 * - Docks change the centre's width on a spring that cannot overshoot, and the grid is told its
 *   final column count up front, so tiles re-flow once and glide rather than hopping per threshold.
 */
export function OnePageApp({ g }: { g: Gallery }) {
  const s = useOnePage(g);
  const { theme, setTheme } = useTheme();
  const viewport = useViewportWidth();
  const desktop = viewport === null || viewport >= 1024;
  const live = useLive(s.ready);
  const searchRef = useRef<HTMLInputElement>(null);
  const [wantSearch, setWantSearch] = useState(false);
  const { band, reduced } = useSprings();
  const { view, icon } = s;

  // The import draft lives here, so Import's rail, centre and inspector share it and it survives a view switch.
  const draft = useImportDraft({ onImported: (result) => { s.refreshLibrary(); s.toast(`${result.library.name} imported`); } });
  const openPack = useImportHandoff(g, s);

  const gridView = view === "library" || view === "review";
  // Every view uses the same three surfaces, so switching views swaps modules without moving the layout.
  const railOpen = desktop && s.prefs.rail;
  const dockOpen = desktop && (view === "library" ? s.prefs.inspector : true);
  const sheetOpen = !desktop && s.sheetOpen && (view === "import" ? Boolean(draft.selected) && draft.step === 2 && !draft.result : Boolean(icon));

  // Columns for the width the centre surface is heading to (see LibraryView).
  const cols = useMemo(() => {
    if (viewport === null) return null;
    if (viewport < 640) return s.prefs.compact ? 4 : 3;
    const centre = viewport - 2 * GAP - (railOpen ? RAIL_WIDTH + GAP : 0) - (dockOpen ? s.prefs.inspectorWidth + GAP : 0);
    const [min, gap] = s.prefs.compact ? [84, 8] : [104, 10];
    return Math.max(2, Math.floor((centre - 40 + gap) / (min + gap)));
  }, [viewport, railOpen, dockOpen, s.prefs.inspectorWidth, s.prefs.compact]);

  // A sheet should not pop up just because the view changed on a small screen.
  const lastView = useRef(view);
  useEffect(() => {
    if (lastView.current === view) return;
    lastView.current = view;
    s.setSheetOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  useEffect(() => {
    if (!wantSearch || !gridView) return;
    const t = window.setTimeout(() => { searchRef.current?.focus(); searchRef.current?.select(); setWantSearch(false); }, 40);
    return () => window.clearTimeout(t);
  }, [wantSearch, gridView]);

  const setPinned = (inspector: boolean) => s.setPrefs((p) => ({ ...p, inspector }));
  const closeInspector = () => {
    if (desktop) setPinned(false);
    else s.setSheetOpen(false);
  };

  // One keyboard map for the whole app.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = Boolean(target.closest("input, textarea, select, [role=combobox], [role=listbox], [contenteditable], [class*='dialkit']"));
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !typing)) {
        e.preventDefault();
        if (!gridView) s.setView("library");
        s.setSheetOpen(false);
        setWantSearch(true);
        return;
      }
      if (e.key === "Escape") {
        if (sheetOpen) s.setSheetOpen(false);
        else if (view !== "library") s.setView("library");
        else if (!typing) s.setActiveId(null);
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (["1", "2", "3", "4"].includes(key)) { e.preventDefault(); s.setView(VIEW_ORDER[Number(key) - 1]); }
      else if (key === "j" || key === "k") { if (view !== "import") { e.preventDefault(); s.step(key === "j" ? 1 : -1); } }
      else if (key === "s" && icon) { e.preventDefault(); s.toggleSaved(icon.id); s.toast(s.saved.includes(icon.id) ? "Removed from Saved" : "Saved"); }
      else if (key === "enter" && view === "library" && icon) {
        const button = target.closest("button, a");
        if (button && !(button.closest("[data-id]") && button.getAttribute("aria-pressed") === "true")) return;
        e.preventDefault();
        s.setView("studio");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, view, icon, gridView, sheetOpen, desktop]);

  const inspector = (onClose?: () => void) => (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.div key={view === "import" ? "import" : view === "library" ? "customize" : "tune"} className="h-full"
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={band}>
        {view === "import" ? <ImportInspector d={draft} onClose={onClose} />
          : !icon ? <EmptyInspector loading={g.loading} tune={view !== "library"} />
          : view === "library" ? <CustomizeInspector g={g} s={s} icon={icon} onClose={onClose ?? closeInspector} />
          : <TuneInspector g={g} s={s} icon={icon} onClose={onClose} />}
      </motion.div>
    </AnimatePresence>
  );

  return (
    <div className="op-app" data-view={view}>
      {/* Top bar: sits on the canvas, like the surfaces below it */}
      <header className="relative z-30 grid h-16 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 lg:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <motion.span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-accent text-fg-on-accent" whileHover={reduced ? undefined : { rotate: -12, scale: 1.08 }} transition={band}>
            <Icon.logo size={16} />
          </motion.span>
          <span className="hidden text-base font-semibold tracking-tight sm:block">Livecons</span>
        </div>
        <nav aria-label="Workspace views" className="op-surface !rounded-xl p-[3px]">
          <Segmented label="Workspace view" size="lg" className="!bg-transparent !p-0" iconOnlyBelow="md" value={view} onChange={(v: View) => s.setView(v)} options={VIEWS} />
        </nav>
        <div className="flex items-center justify-end gap-1">
          {view === "library" && (
            <Pressable iconOnly className={cn("hidden lg:inline-flex", s.prefs.inspector && "text-fg-accent")} aria-label={s.prefs.inspector ? "Hide inspector" : "Show inspector"} aria-pressed={s.prefs.inspector} aria-controls="op-inspector"
              onClick={() => setPinned(!s.prefs.inspector)}><Icon.inspectorToggle size={17} /></Pressable>
          )}
          <SettingsMenu s={s} />
          <Pressable iconOnly aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            <Swap id={theme}>{theme === "dark" ? <Icon.sun size={17} /> : <Icon.moon size={17} />}</Swap>
          </Pressable>
        </div>
      </header>

      {/* Workspace: rail · centre · inspector */}
      <div className="flex min-h-0 flex-1 px-3 pb-3">
        <Slot open={railOpen} width={RAIL_WIDTH + GAP} live={live} className="hidden lg:block">
          <AnimatePresence initial={false}>
            {railOpen && (
              <motion.aside key="rail" aria-label="Library" className="op-surface absolute inset-y-0 left-0 overflow-hidden" style={{ width: RAIL_WIDTH }}
                initial={reduced ? { opacity: 0 } : { x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={reduced ? { opacity: 0 } : { x: -28, opacity: 0 }}
                transition={{ default: band, opacity: { duration: reduced ? 0 : 0.18 } }}>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div key={view === "import" ? "import" : "library"} className="h-full" initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={band}>
                    {view === "import" ? <ImportRail d={draft} /> : <Rail g={g} s={s} />}
                  </motion.div>
                </AnimatePresence>
              </motion.aside>
            )}
          </AnimatePresence>
        </Slot>

        {/* The root layout already provides <main>, so the centre surface is a labelled region. */}
        <section aria-label="Workspace" className="op-surface relative min-w-0 flex-1 overflow-hidden" aria-hidden={sheetOpen || undefined}>
          <AnimatePresence mode="popLayout" initial={false} custom={s.direction}>
            <motion.div key={gridView ? "grid" : view} custom={s.direction} variants={reduced ? paneReduced : pane} initial="enter" animate="center" exit="exit"
              transition={{ default: band, opacity: { duration: reduced ? 0 : 0.16 } }} className="absolute inset-0">
              {gridView ? <LibraryView g={g} s={s} searchRef={searchRef} cols={cols} />
                : view === "import" ? <ImportCentre d={draft} s={s} cols={cols} railVisible={railOpen} onOpenPack={openPack} />
                : icon ? <Stage g={g} s={s} icon={icon} />
                : (
                  <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-subtle text-fg-accent"><Icon.cursor size={22} /></span>
                    <p className="text-sm font-semibold">{g.loading ? "Opening the Studio…" : "Nothing to tune yet"}</p>
                    {!g.loading && <><p className="max-w-[280px] text-[13px] text-fg-muted">No icon matches the current filters. Pick one in the Library and it opens here.</p>
                      <Pressable tone="outline" onClick={() => { s.clearFilters(); s.setView("library"); }}><Icon.library size={14} />Go to Library</Pressable></>}
                  </div>
                )}
            </motion.div>
          </AnimatePresence>
        </section>

        <InspectorDock open={dockOpen} live={live} s={s}>{inspector(view === "library" ? closeInspector : undefined)}</InspectorDock>
      </div>

      <InspectorSheet open={sheetOpen} onClose={() => s.setSheetOpen(false)}>{inspector(() => s.setSheetOpen(false))}</InspectorSheet>

      {/* Small screens: Studio keeps its tuning panel one tap away */}
      <AnimatePresence>
        {!desktop && view === "studio" && icon && !s.sheetOpen && (
          <motion.div key="tune-fab" className="fixed bottom-5 right-4 z-30" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }} transition={band}>
            <Pressable tone="primary" size="lg" className="!rounded-full shadow-raised" onClick={() => s.setSheetOpen(true)}><Icon.tune size={16} />Tune</Pressable>
          </motion.div>
        )}
      </AnimatePresence>

      <Toasts items={s.toasts} />
    </div>
  );
}
