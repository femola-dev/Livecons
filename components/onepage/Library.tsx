"use client";

import { Select } from "@/components/ui/Dropdown";

import { AnimatePresence, motion } from "motion/react";
import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import { LiveIcon, type LiveIconHandle } from "@/components/icon/LiveIcon";
import type { Gallery, TriggerFilter } from "@/components/gallery/useGallery";
import { RECIPES } from "@/lib/motion/recipes";
import type { MotionSpec } from "@/lib/motion/types";
import type { IconMetadata, IconVariant } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { CATEGORY_ICON, Icon, type IconType } from "@/components/ui/brand-icons";
import { Kbd, Pressable, ScrollArea, Segmented, Swap, Ticker, statusMeta, type StatusKey } from "./micro";
import { useSprings } from "./physics";
import { UseCaseName } from "./UseCaseName";
import { OWNER_MODE, type OnePage, type StatusFilter } from "./useOnePage";

const PAGE = 72;
const holds = (spec: MotionSpec | null) => Boolean(spec?.parts.some((p) => RECIPES[p.recipe].hold));
const RECIPE_OPTIONS = Object.values(RECIPES).filter((r) => r.id !== "none");

/* ================================================================== Rail */

export function RailItem({ active, group, icon: ItemIcon, label, count, onClick, dot, disabled, title }: {
  active: boolean; group: string; icon?: IconType; label: string; count?: number | string; onClick: () => void; dot?: string; disabled?: boolean; title?: string;
}) {
  const { glide, tap } = useSprings();
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      disabled={disabled}
      title={title}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={tap}
      className={cn(
        "group relative flex min-h-10 w-full items-center gap-2.5 rounded-[10px] px-3 text-left text-xs transition-colors duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-45",
        active ? "font-medium text-fg-accent" : "text-fg-muted hover:text-fg"
      )}
    >
      {active ? (
        <motion.span layoutId={`op-rail-${group}`} transition={glide} className="absolute inset-0 rounded-[10px] bg-accent-subtle" />
      ) : (
        <span className="absolute inset-0 rounded-[10px] bg-tile opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
      )}
      <span className="relative flex min-w-0 flex-1 items-center gap-2.5">
        {dot ? <span className={cn("mx-1 h-1.5 w-1.5 shrink-0 rounded-full", dot)} /> : ItemIcon ? <ItemIcon size={15} className="shrink-0" /> : null}
        <span className="truncate">{label}</span>
      </span>
      {count !== undefined && <span className="relative font-mono text-[10px] tabular-nums opacity-80">{count}</span>}
    </motion.button>
  );
}

export const RailHeading = ({ children, first }: { children: React.ReactNode; first?: boolean }) => (
  <div className={cn("mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-fg-subtle", !first && "pt-5")}>{children}</div>
);

/** Left module: where you are in the library. In Review it also carries the approval filters. */
export function Rail({ g, s }: { g: Gallery; s: OnePage }) {
  const review = s.view === "review";
  const { settle } = useSprings();
  const activeKey = s.savedOnly ? "saved" : g.category === "All" ? "all" : g.category;
  const statuses: StatusFilter[] = ["all", "auto", "custom", "reviewed"];
  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Bottom padding keeps the last category clear of the floating UI-history chip. */}
      <ScrollArea className="min-h-0 flex-1" contentClassName="px-2.5 pb-16 pt-4">
        <RailHeading first>Library</RailHeading>
        <RailItem group="nav" active={activeKey === "all"} icon={Icon.library} label="All icons" count={g.categories[0]?.count ?? "—"}
          onClick={() => { g.setCategory("All"); s.setSavedOnly(false); }} />
        <RailItem group="nav" active={activeKey === "saved"} icon={Icon.bookmark} label="Saved" count={s.saved.length}
          onClick={() => { g.setCategory("All"); s.setSavedOnly(true); }} />

        <AnimatePresence initial={false}>
          {review && (
            <motion.div key="status" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              transition={settle} className="overflow-hidden">
              <RailHeading>Approval</RailHeading>
              {statuses.map((key) => (
                <RailItem key={key} group="status" active={s.status === key} label={key === "all" ? "Every status" : statusMeta(key).label}
                  dot={key === "all" ? "bg-line-hover" : statusMeta(key).dot} count={s.reviewCounts[key]} onClick={() => s.setStatus(key)} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <RailHeading>Use cases</RailHeading>
        <nav aria-label="Use cases">
          {g.categories.filter((c) => c.name !== "All").map(({ name, count }) => (
            <RailItem key={name} group="nav" active={activeKey === name} icon={Object.hasOwn(CATEGORY_ICON, name) ? CATEGORY_ICON[name] : Icon.shapes} label={name} count={count}
              onClick={() => { g.setCategory(name); s.setSavedOnly(false); }} />
          ))}
        </nav>
      </ScrollArea>
    </div>
  );
}

/* ================================================================== Tile */

type TileProps = {
  icon: IconMetadata; variant: IconVariant; spec: MotionSpec | null; selected: boolean; saved: boolean; paused: boolean;
  status: StatusKey | null; rate: number; index: number; cols: number | null;
  onSelect: (id: string) => void; onOpen: (id: string) => void; onSave: (id: string) => void;
  register: (id: string, handle: LiveIconHandle | null) => void;
};

/**
 * One icon in the grid. The outer box is the hit area and never moves under the pointer: hover
 * lift and press squash happen on the face inside it, so the pointer cannot fall off a tile it is
 * resting on. The outer box only moves when the column count changes, and then it glides (FLIP).
 */
const Tile = memo(function Tile({ icon, variant, spec, selected, saved, paused, status, rate, index, cols, onSelect, onOpen, onSave, register }: TileProps) {
  const ref = useRef<LiveIconHandle>(null);
  const [hover, setHover] = useState(false);
  // The face lifts for a pointer only. Keyboard focus plays the icon too, but the focus ring is on
  // the static hit area, so a lifted face would sit 2px above its own ring.
  const [lift, setLift] = useState(false);
  const [pressed, setPressed] = useState(false);
  const { tap, glide, band, reduced } = useSprings();
  const data = icon.variants[variant];
  const loops = spec?.trigger === "loop";

  useEffect(() => {
    register(icon.id, ref.current);
    return () => register(icon.id, null);
  }, [icon.id, register]);

  useEffect(() => {
    const handle = ref.current;
    if (!handle) return;
    if (paused || !(hover || loops)) handle.stopAnimation();
    else handle.startAnimation();
  }, [hover, paused, loops, spec]);

  return (
    <motion.div
      data-id={icon.id}
      layout={reduced ? false : "position"}
      layoutDependency={cols}
      transition={{ layout: glide }}
      className="op-tile group relative min-w-0"
      onMouseEnter={() => { setHover(true); setLift(true); }}
      onMouseLeave={() => { setHover(false); setLift(false); setPressed(false); }}
      onFocus={() => setHover(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHover(false); }}
    >
      <motion.div className="op-tile-face pointer-events-none absolute inset-0 flex flex-col" style={{ animationDelay: `${Math.min(index % PAGE, 14) * 8}ms` }}
        initial={false} animate={{ y: lift && !pressed && !reduced ? -2 : 0, scale: pressed ? 0.96 : 1 }} transition={tap}>
        <motion.span layout={!reduced} layoutDependency={cols} transition={{ layout: glide }} style={{ borderRadius: 14 }}
          className={cn("absolute inset-0 border transition-colors duration-150", selected ? "border-transparent bg-accent-subtle" : "border-line bg-app group-hover:border-line-hover group-hover:shadow-xs")} />
        {selected && <motion.span layoutId="op-selection" transition={glide} style={{ borderRadius: 14 }} className="absolute inset-0 ring-2 ring-inset ring-accent" />}
        {status && <span title={statusMeta(status).label} className={cn("absolute left-3 top-3 h-1.5 w-1.5 rounded-full", statusMeta(status).dot)} />}
        <div className={cn("relative flex flex-1 items-center justify-center pt-3", selected ? "text-fg-accent" : "text-fg")}>
          {data ? <LiveIcon ref={ref} paths={data.paths} viewBox={data.viewBox} spec={spec} size={30} playbackRate={rate} /> : <span className="text-xs text-fg-subtle">—</span>}
        </div>
        <span className={cn("relative truncate px-2.5 pb-2.5 text-center text-[11px]", selected ? "font-medium text-fg-accent" : "text-fg-muted")}>{icon.name}</span>
      </motion.div>
      <button type="button" aria-label={`Select ${icon.name}`} aria-pressed={selected} title={icon.name} onClick={() => onSelect(icon.id)} onDoubleClick={() => onOpen(icon.id)}
        onPointerDown={() => setPressed(true)} onPointerUp={() => setPressed(false)} onPointerCancel={() => setPressed(false)}
        className="absolute inset-0 rounded-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent" />
      <button type="button" aria-label={`${saved ? "Remove" : "Save"} ${icon.name}`} aria-pressed={saved} onClick={() => onSave(icon.id)}
        className={cn("op-tile-save absolute right-0.5 top-0.5 z-10 flex h-9 w-9 items-center justify-center rounded-xl transition-opacity after:absolute after:-inset-0.5 duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
          saved ? "text-fg-accent" : "text-fg-subtle opacity-0 hover:text-fg group-focus-within:opacity-100 group-hover:opacity-100")}>
        <motion.span key={String(saved)} className="relative inline-flex" initial={saved && !reduced ? { scale: 0.3, rotate: -18 } : false} animate={{ scale: 1, rotate: 0 }} transition={band}>
          <Icon.bookmark size={14} />
          {saved && !reduced && <motion.span aria-hidden className="absolute inset-[-6px] rounded-full border border-accent" initial={{ scale: 0.4, opacity: 0.7 }} animate={{ scale: 1.5, opacity: 0 }} transition={{ duration: 0.45, ease: "easeOut" }} />}
        </motion.span>
      </button>
    </motion.div>
  );
});

/* ================================================================== Library / Review grid */

const TRIGGERS: { value: TriggerFilter; label: string }[] = [
  { value: "all", label: "Any" }, { value: "hover", label: "Hover" }, { value: "click", label: "Click" }, { value: "loop", label: "Loop" },
];

function Empty({ icon: EmptyIcon, title, children, action }: { icon: IconType; title: string; children: React.ReactNode; action?: React.ReactNode }) {
  const { band, reduced } = useSprings();
  return (
    <motion.div initial={reduced ? false : { opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={band}
      className="flex min-h-[300px] flex-col items-center justify-center gap-3 px-8 py-10 text-center">
      <motion.span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-subtle text-fg-accent"
        animate={reduced ? undefined : { y: [0, -5, 0] }} transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}>
        <EmptyIcon size={22} />
      </motion.span>
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="max-w-[300px] text-[13px] leading-relaxed text-fg-muted">{children}</p>
      {action}
    </motion.div>
  );
}

/**
 * Centre module for Library and Review: the same grid, so switching between browsing and approving
 * keeps the scroll position and selection. Review adds status dots, playback speed and "Play all".
 *
 * `cols` is the column count for the width this surface is heading to (worked out by the shell).
 * Setting it explicitly means a panel sliding open changes the columns once, not at every
 * threshold the animated width happens to cross; the tiles then glide to their new places.
 * The toolbar and heading keep the same height in both views, so the grid never jumps vertically.
 */
export function LibraryView({ g, s, searchRef, cols }: { g: Gallery; s: OnePage; searchRef: React.RefObject<HTMLInputElement>; cols: number | null }) {
  const review = s.view === "review";
  const scrollRef = useRef<HTMLDivElement>(null);
  const handles = useRef(new Map<string, LiveIconHandle>());
  const waveTimers = useRef<number[]>([]);
  const [limit, setLimit] = useState(PAGE);
  const { band, settle, reduced } = useSprings();

  const register = useCallback((id: string, handle: LiveIconHandle | null) => {
    if (handle) handles.current.set(id, handle);
    else handles.current.delete(id);
  }, []);
  const openRef = useRef(s.openInStudio);
  openRef.current = s.openInStudio;
  const open = useCallback((id: string) => openRef.current(id), []);

  useEffect(() => {
    setLimit(PAGE);
    scrollRef.current?.scrollTo({ top: 0 });
  }, [g.library, g.query, g.category, g.variant, g.trigger, s.savedOnly, s.status, s.recipe, review]);

  // Follow the selection only when it moved by keyboard or deep link. A click is already under the pointer.
  const activeIndex = s.list.findIndex((i) => i.id === s.activeId);
  useEffect(() => {
    if (s.stepNonce === 0 || activeIndex < 0) return;
    if (activeIndex >= limit) { setLimit(Math.ceil((activeIndex + 1) / PAGE) * PAGE); return; }
    scrollRef.current?.querySelector(`[data-id="${CSS.escape(s.list[activeIndex].id)}"]`)?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.stepNonce, limit]);

  useEffect(() => () => waveTimers.current.forEach((t) => window.clearTimeout(t)), []);
  const playAll = () => {
    waveTimers.current.forEach((t) => window.clearTimeout(t));
    const visible = s.list.slice(0, limit);
    const gap = Math.min(28, 4000 / Math.max(1, visible.length));
    waveTimers.current = visible.map((item, i) =>
      window.setTimeout(() => {
        const handle = handles.current.get(item.id);
        handle?.replay();
        if (holds(s.specOf(item.id, g.variant))) window.setTimeout(() => handle?.stopAnimation(), 900 / s.playbackRate);
      }, i * gap)
    );
  };

  const title = s.savedOnly ? "Saved" : g.category === "All" ? (review ? "Motion review" : "All icons") : g.category;
  const approved = s.reviewCounts.all ? s.reviewCounts.reviewed / s.reviewCounts.all : 0;
  const gridStyle = cols ? { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Toolbar: one row in both views */}
      <div className="flex shrink-0 flex-col gap-2.5 border-b border-line px-5 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex max-w-full shrink-0 items-center gap-2.5">
            <span className="relative min-w-0">
              <Select aria-label="Icon pack" value={g.library} onValueChange={(value) => g.setLibrary(value)} disabled={g.loading || !g.libraries.length}
                className="op-select !h-11 w-full max-w-[220px] appearance-none !rounded-xl !pl-3.5 !pr-3 font-medium disabled:opacity-60">
                {g.libraries.length ? g.libraries.map((pack) => <option key={pack.id} value={pack.id} data-icon="library" data-count={pack.iconCount} data-description={pack.source === "upload" ? "Imported icon pack" : "Built-in library"}>{pack.name}</option>) : <option value="livecons">Universal Icons</option>}
              </Select>

            </span>
            <Segmented size="lg" label="Icon style" value={g.variant} onChange={g.setVariant} options={(["Lined", "Filled"] as const).map((style) => ({ value: style, label: style, disabled: g.libraries.find((pack) => pack.id === g.library)?.variants.includes(style) === false }))} />
          </div>
          <label className="relative flex h-11 min-w-[200px] flex-1 items-center rounded-xl border border-line-control bg-tile transition-[border-color,box-shadow,background-color] duration-200 focus-within:border-line-selected focus-within:bg-app focus-within:shadow-[0_0_0_4px_rgb(var(--lc-accent-rgb)/0.12)]">
            <Icon.search size={16} className="pointer-events-none absolute left-3.5 text-fg-muted" />
            <input ref={searchRef} type="search" aria-label="Search icons" placeholder={review ? "Search icons to review…" : "Search icons, categories, tags…"}
              value={g.query} onChange={(e) => g.setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Escape") { if (g.query) g.setQuery(""); else e.currentTarget.blur(); e.stopPropagation(); } }}
              className="h-full w-full bg-transparent pl-10 pr-14 text-[13px] outline-none placeholder:text-fg-muted" />
            <span className="absolute right-[5px] flex items-center">
              <Swap id={g.query ? "clear" : "hint"}>
                {g.query
                  ? <Pressable iconOnly size="sm" className="rounded-md" aria-label="Clear search" onClick={() => { g.setQuery(""); searchRef.current?.focus(); }}><Icon.close size={15} /></Pressable>
                  : <span className="pr-[7px]"><Kbd>⌘K</Kbd></span>}
              </Swap>
            </span>
          </label>
          {review ? (
            <>
              <Segmented size="lg" label="Playback speed" value={String(s.playbackRate)} onChange={(v) => s.setPlaybackRate(Number(v))}
                options={[{ value: "1", label: "1×" }, { value: "0.5", label: "0.5×" }, { value: "0.1", label: "0.1×" }]} />
              <Pressable tone="outline" size="lg" onClick={playAll} disabled={!s.list.length}><Icon.play size={14} />Play all</Pressable>
            </>
          ) : (
            <>
              <Segmented size="lg" label="Motion trigger" className="hidden md:inline-flex" value={g.trigger} onChange={g.setTrigger} options={TRIGGERS} />
              <Pressable iconOnly size="lg" tone="outline" aria-label={g.paused ? "Resume previews" : "Pause previews"} aria-pressed={g.paused} onClick={() => g.setPaused(!g.paused)}>
                <Swap id={g.paused ? "play" : "pause"}>{g.paused ? <Icon.play size={15} /> : <Icon.pause size={15} />}</Swap>
              </Pressable>
            </>
          )}
        </div>
        {/* Filters that live in the rail on wide screens */}
        <div className={cn("flex flex-wrap items-center gap-2", s.prefs.rail && "lg:hidden")}>
          <Select aria-label="Category" value={g.category} onValueChange={(value) => { g.setCategory(value); s.setSavedOnly(false); }} className="op-select min-w-0 flex-1">
            {g.categories.map(({ name, count }) => <option key={name} value={name} data-icon={`category:${name}`} data-count={count}>{name === "All" ? "All use cases" : name}</option>)}
          </Select>
          {review && (
            <Select aria-label="Approval status" value={s.status} onValueChange={(value) => s.setStatus(value as StatusFilter)} className="op-select">
              <option value="all" data-icon="shapes">Every status</option><option value="auto" data-icon="motion">Auto</option><option value="custom" data-icon="tune">Custom</option><option value="reviewed" data-icon="approve">Reviewed</option>
            </Select>
          )}
          <Pressable iconOnly tone={s.savedOnly ? "soft" : "outline"} aria-label="Show saved icons" aria-pressed={s.savedOnly} onClick={() => s.setSavedOnly(!s.savedOnly)}><Icon.bookmark size={15} /></Pressable>
        </div>
      </div>

      {g.category !== "All" && g.libraries.find((p) => p.id === g.library)?.source === "upload" && <div className="px-5 pt-3"><UseCaseName g={g} s={s} /></div>}

      {/* Heading: fixed height; Review's extra controls sit on the right of it */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 px-5">
        <div className="flex min-w-0 items-baseline gap-2">
          <h1 className="truncate text-[13px] font-semibold">{title}</h1>
          <span className="font-mono text-[11px] text-fg-muted">{g.loading ? "Loading…" : <Ticker value={s.list.length} />}</span>
        </div>
        <div className="flex min-w-0 items-center gap-3">
          {review && (
            <>
              <div className="hidden items-center gap-2.5 text-[11px] text-fg-muted md:flex">
                <div className="h-1.5 w-28 overflow-hidden rounded-full bg-track" role="progressbar" aria-label="Approved" aria-valuemin={0} aria-valuemax={s.reviewCounts.all} aria-valuenow={s.reviewCounts.reviewed}>
                  <motion.div className="h-full rounded-full bg-success" initial={false} animate={{ width: `${approved * 100}%` }} transition={settle} />
                </div>
                <span className="whitespace-nowrap font-mono tabular-nums"><Ticker value={s.reviewCounts.reviewed} /> / {s.reviewCounts.all.toLocaleString()} approved</span>
              </div>
              <Select aria-label="Motion recipe" value={s.recipe} onValueChange={(value) => s.setRecipe(value)} className="op-select !h-8">
                <option value="all">Any motion</option>
                {RECIPE_OPTIONS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
              </Select>
            </>
          )}
          <AnimatePresence initial={false}>
            {s.filtersActive && (
              <motion.div key="reset" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={band}>
                <Pressable size="sm" tone="ghost" className="text-fg-accent hover:text-fg-accent" onClick={s.clearFilters}><Icon.reset size={12} />Reset filters</Pressable>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Grid */}
      <ScrollArea ref={scrollRef} className="min-h-0 flex-1" contentClassName="px-5 pb-6" aria-busy={g.loading}>
        {g.loading ? (
          <div className={cn("op-grid", s.prefs.compact && "op-grid-compact")} style={gridStyle} aria-label="Loading icons">
            {Array.from({ length: 28 }, (_, i) => <div key={i} className="op-tile-skeleton rounded-[14px]" style={{ animationDelay: `${i * 40}ms` }} />)}
          </div>
        ) : g.error ? (
          <Empty icon={Icon.warning} title="A little connection hiccup" action={<Pressable tone="outline" onClick={g.retry}><Icon.replay size={14} />Try again</Pressable>}>{g.error}</Empty>
        ) : s.list.length === 0 ? (
          <Empty icon={s.savedOnly && !g.query ? Icon.bookmark : Icon.noResults} title={s.savedOnly && !g.query ? "A home for your favourites" : "Nothing matches"}
            action={s.filtersActive ? <Pressable tone="outline" onClick={s.clearFilters}>Clear filters</Pressable> : undefined}>
            {s.savedOnly && !g.query ? "Save icons with the bookmark on any tile and they’ll be waiting here." : "Try a different word, or clear the filters to see the whole library."}
          </Empty>
        ) : (
          <>
            <div className={cn("op-grid", s.prefs.compact && "op-grid-compact")} style={gridStyle}>
              {s.list.slice(0, limit).map((item, index) => (
                <Tile key={item.id} icon={item} variant={g.variant} spec={s.specOf(item.id, g.variant)} selected={item.id === s.activeId}
                  saved={s.saved.includes(item.id)} paused={g.paused} status={review ? s.statusOf(item.id, g.variant) : null} rate={review ? s.playbackRate : 1}
                  index={index} cols={cols} onSelect={s.select} onOpen={open} onSave={s.toggleSaved} register={register} />
              ))}
            </div>
            {s.list.length > limit && (
              <div className="flex justify-center pt-6">
                <Pressable tone="outline" onClick={() => setLimit((n) => n + PAGE)}>Show {Math.min(PAGE, s.list.length - limit)} more<Icon.chevronDown size={14} /></Pressable>
              </div>
            )}
          </>
        )}
      </ScrollArea>

      {/* Footer */}
      <div className="flex h-10 shrink-0 items-center justify-between gap-3 border-t border-line px-5 text-[11px] text-fg-muted">
        <span>{g.loading ? "Getting things ready" : `${Math.min(limit, s.list.length)} of ${s.list.length.toLocaleString()} shown`}</span>
        <span className="hidden items-center gap-1.5 sm:flex">
          {review
            ? OWNER_MODE ? <><Kbd>R</Kbd> approve<span className="mx-1.5 text-fg-subtle">·</span><Kbd>Space</Kbd> replay</> : <>Read-only outside local dev<span className="mx-1.5 text-fg-subtle">·</span><Kbd>Space</Kbd> replay</>
            : <>Hover to preview<span className="mx-1.5 text-fg-subtle">·</span>Double-click for Studio</>}
        </span>
      </div>
    </div>
  );
}
