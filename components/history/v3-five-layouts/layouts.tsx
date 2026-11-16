"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, CornerDownLeft, Pause, Play, Search } from "@/components/ui/brand-icons";
import { cn } from "@/lib/utils/cn";
import { IconCard } from "./IconCard";
import { Button, buttonClass } from "@/components/ui/Button";
import { Eyebrow, SearchField } from "@/components/ui/Display";
import {
  CategoryChips,
  Glyph,
  GridSkeleton,
  IconDetail,
  IconRow,
  NoResults,
  ResultCount,
  StyleSwitch,
  TriggerSwitch,
  useCopyComponent,
  useStepKeys,
} from "./parts";
import { detailUrl, type Gallery, type TriggerFilter } from "./useGallery";

type LayoutProps = { g: Gallery; searchRef: React.RefObject<HTMLInputElement> };

const roomyGrid = "grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7";
const denseGrid = "grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-2";

function PauseButton({ g }: { g: Gallery }) {
  return (
    <Button variant="ghost" size="sm" onClick={() => g.setPaused(!g.paused)} aria-pressed={g.paused}>
      {g.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
      {g.paused ? "Resume previews" : "Pause previews"}
    </Button>
  );
}

function Search_({ g, searchRef, className, ...rest }: LayoutProps & { className?: string; shortcut?: string }) {
  return (
    <SearchField
      ref={searchRef}
      wrapperClassName={className}
      placeholder={g.loading ? "Search icons" : `Search ${g.icons.length.toLocaleString()} icons`}
      aria-label="Search icons"
      value={g.query}
      onChange={(e) => g.setQuery(e.target.value)}
      onClear={() => g.setQuery("")}
      shortcut="⌘K"
      {...rest}
    />
  );
}

/* ================================================================ 1 · Browse
 * Discovery. Hero + chips + roomy grid. Best for first visits and scanning.
 */
export function BrowseLayout({ g, searchRef }: LayoutProps) {
  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-28 pt-10 sm:px-6 lg:px-8 lg:pt-14">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <Eyebrow value={g.loading ? "…" : g.icons.length.toLocaleString()}>motion-ready icons</Eyebrow>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">Discovery Gallery</h1>
          <p className="mt-3 max-w-xl text-base text-fg-muted">
            Hover any icon to preview its motion. Open one to choreograph individual paths and export a React
            component.
          </p>
        </div>
        <StyleSwitch g={g} className="w-[200px]" />
      </div>

      <div className="mt-8 flex flex-col gap-3 md:flex-row md:items-center">
        <Search_ g={g} searchRef={searchRef} className="flex-1" />
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-fg-muted">Trigger</span>
          <TriggerSwitch g={g} />
        </div>
      </div>
      <div className="mt-4">
        <CategoryChips g={g} />
      </div>

      <div className="mt-6 flex items-center justify-between">
        <ResultCount g={g} />
        <PauseButton g={g} />
      </div>

      <div className="mt-4">
        {g.loading ? (
          <GridSkeleton className={roomyGrid} />
        ) : g.filtered.length === 0 ? (
          <NoResults g={g} />
        ) : (
          <div className={roomyGrid}>
            {g.filtered.map((icon) => (
              <IconCard
                key={icon.id}
                icon={icon}
                animation={g.animations[icon.id]}
                activeVariant={g.variant}
                isGlobalStopped={g.paused}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ================================================================ 2 · Library
 * Navigation. Persistent category sidebar with counts, filters in one place,
 * dense grid. Best for working across a large set by category.
 */
export function LibraryLayout({ g, searchRef }: LayoutProps) {
  return (
    <div className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="border-line px-4 py-6 sm:px-6 lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:overflow-y-auto lg:border-r lg:px-5">
        <Search_ g={g} searchRef={searchRef} />

        <div className="mt-6">
          <p className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-fg-subtle">Style</p>
          <StyleSwitch g={g} className="w-full" />
        </div>

        <div className="mt-6">
          <p className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-fg-subtle">Trigger</p>
          <TriggerSwitch g={g} className="w-full" />
        </div>

        <nav aria-label="Categories" className="mt-6">
          <p className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-fg-subtle">Categories</p>
          <ul className="space-y-0.5">
            {g.categories.map(({ name, count }) => {
              const active = g.category === name;
              return (
                <li key={name}>
                  <button
                    type="button"
                    aria-current={active ? "true" : undefined}
                    onClick={() => g.setCategory(name)}
                    className={cn(
                      "flex h-9 w-full items-center justify-between rounded-lg px-3 text-sm transition-colors duration-150",
                      "focus-visible:outline-none focus-visible:ring-2",
                      active ? "bg-accent-subtle font-medium text-fg-accent" : "text-fg-muted hover:bg-tile hover:text-fg"
                    )}
                  >
                    {name}
                    <span className={cn("font-mono text-xs tabular-nums", active ? "text-fg-accent" : "text-fg-subtle")}>
                      {count}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      <section className="min-w-0 px-4 pb-28 pt-6 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-fg">{g.category === "All" ? "All icons" : g.category}</h1>
            <ResultCount g={g} className="mt-1" />
          </div>
          <PauseButton g={g} />
        </div>
        <div className="mt-5">
          {g.loading ? (
            <GridSkeleton count={24} className={denseGrid} />
          ) : g.filtered.length === 0 ? (
            <NoResults g={g} />
          ) : (
            <div className={denseGrid}>
              {g.filtered.map((icon) => (
                <IconCard
                  key={icon.id}
                  icon={icon}
                  animation={g.animations[icon.id]}
                  activeVariant={g.variant}
                  isGlobalStopped={g.paused}
                  compact
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

/* ================================================================ 3 · Inspector
 * Comparison. Click selects instead of navigating; a sticky panel previews,
 * copies or opens the selection. Best for picking between similar icons.
 */
export function InspectorLayout({ g, searchRef }: LayoutProps) {
  useStepKeys(g);
  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-28 pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <Search_ g={g} searchRef={searchRef} className="flex-1" />
        <StyleSwitch g={g} />
        <TriggerSwitch g={g} />
      </div>
      <div className="mt-3">
        <CategoryChips g={g} />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="min-w-0">
          <div className="mb-3 flex items-center justify-between">
            <ResultCount g={g} />
            <p className="hidden text-xs text-fg-subtle sm:block">Click to inspect · ← → to step</p>
          </div>
          {g.loading ? (
            <GridSkeleton count={20} className={denseGrid} />
          ) : g.filtered.length === 0 ? (
            <NoResults g={g} />
          ) : (
            <div className={denseGrid}>
              {g.filtered.map((icon) => (
                <IconCard
                  key={icon.id}
                  icon={icon}
                  animation={g.animations[icon.id]}
                  activeVariant={g.variant}
                  isGlobalStopped={g.paused}
                  compact
                  selected={g.selected?.id === icon.id}
                  onSelect={() => g.setSelectedId(icon.id)}
                />
              ))}
            </div>
          )}
        </section>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-sheet border border-line bg-tile p-5">
            <IconDetail g={g} icon={g.selected} />
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ================================================================ 4 · Focus
 * Review. One icon fills the stage, both styles side by side, J/K to step.
 * Best for QA passes and checking Lined/Filled parity.
 */
export function FocusLayout({ g, searchRef }: LayoutProps) {
  useStepKeys(g);
  const icon = g.selected;
  const listRef = useRef<HTMLDivElement>(null);
  const idx = icon ? g.filtered.findIndex((i) => i.id === icon.id) : -1;
  const animation = icon ? g.animations[icon.id] : undefined;
  const { copy, copied, canCopy } = useCopyComponent(icon, g.variant, animation);

  useEffect(() => {
    listRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [icon?.id]);

  return (
    <div className="mx-auto grid max-w-[1440px] grid-cols-1 lg:h-[calc(100vh-4rem)] lg:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="flex min-h-0 flex-col border-line lg:border-r">
        <div className="space-y-3 border-b border-line p-4">
          <Search_ g={g} searchRef={searchRef} />
          <div className="flex items-center justify-between gap-2">
            <ResultCount g={g} className="text-xs" />
            <StyleSwitch g={g} />
          </div>
        </div>
        <div ref={listRef} className="max-h-[40vh] min-h-0 flex-1 overflow-y-auto p-2 lg:max-h-none">
          {g.filtered.map((i) => (
            <IconRow
              key={i.id}
              icon={i}
              variant={g.variant}
              animation={g.animations[i.id]}
              selected={i.id === icon?.id}
              onSelect={() => g.setSelectedId(i.id)}
              paused={g.paused}
            />
          ))}
          {!g.loading && g.filtered.length === 0 && <p className="p-4 text-sm text-fg-muted">No matches.</p>}
        </div>
      </aside>

      <section className="flex min-h-0 flex-col px-4 pb-24 pt-6 sm:px-6 lg:px-10">
        {icon ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-fg">{icon.name}</h1>
                <p className="text-sm text-fg-muted">
                  {icon.category} ·{" "}
                  <span className="font-mono tabular-nums">
                    {idx + 1} / {g.filtered.length}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" iconOnly aria-label="Previous icon (K)" onClick={() => g.step(-1)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="secondary" size="sm" iconOnly aria-label="Next icon (J)" onClick={() => g.step(1)}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <span className="mx-1 h-5 w-px bg-line" />
                <Button variant="secondary" onClick={copy} disabled={!canCopy}>
                  {copied ? "Copied" : "Copy component"}
                </Button>
                <Link href={detailUrl(icon)} className={buttonClass({ variant: "primary" })}>
                  Tune motion
                </Link>
              </div>
            </div>

            <div className="mt-6 grid min-h-[360px] flex-1 grid-cols-1 gap-4 md:grid-cols-2">
              {(["Lined", "Filled"] as const).map((v) => {
                const has = Boolean(icon.variants[v]);
                const active = v === g.variant;
                return (
                  <button
                    key={v}
                    type="button"
                    onClick={() => has && g.setVariant(v)}
                    disabled={!has}
                    aria-pressed={active}
                    className={cn(
                      "canvas-dots relative flex min-h-[280px] items-center justify-center rounded-sheet border text-fg transition-colors duration-150",
                      "focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed",
                      active ? "border-line-selected" : "border-line hover:border-line-hover"
                    )}
                  >
                    <span className="absolute left-4 top-4 flex items-center gap-2 text-sm font-medium text-fg">
                      {v}
                      {icon.variants[v] && (
                        <span className="font-mono text-xs text-fg-subtle">{icon.variants[v]!.pathCount} paths</span>
                      )}
                    </span>
                    {has ? (
                      <Glyph icon={icon} variant={v} animation={animation} size={160} play paused={g.paused} />
                    ) : (
                      <span className="text-sm text-fg-subtle">No {v} version</span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="mt-4 text-center text-xs text-fg-subtle">
              <kbd className="font-mono">J</kbd> / <kbd className="font-mono">K</kbd> to step · click a style to make it
              the active one
            </p>
          </>
        ) : g.loading ? (
          <div className="canvas-dots flex-1 animate-pulse rounded-sheet" />
        ) : (
          <NoResults g={g} />
        )}
      </section>
    </div>
  );
}

/* ================================================================ 5 · Spotlight
 * Retrieval. Search is the page; results list + preview, all keyboard.
 * Best for developers who know what they need: type, arrow, Enter to copy.
 */
export function SpotlightLayout({ g, searchRef }: LayoutProps) {
  const icon = g.selected;
  const listRef = useRef<HTMLDivElement>(null);
  const animation = icon ? g.animations[icon.id] : undefined;
  const { copy, copied, canCopy } = useCopyComponent(icon, g.variant, animation);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    searchRef.current?.focus();
  }, [searchRef]);

  useEffect(() => {
    listRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [icon?.id]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      g.step(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      g.step(-1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      copy();
    }
  };

  return (
    <div className="mx-auto max-w-[1040px] px-4 pb-28 pt-10 sm:px-6 lg:pt-14">
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-fg sm:text-4xl">Find an icon</h1>
        <p className="mt-2 text-base text-fg-muted">Type, use the arrow keys, press Enter to copy the React component.</p>
      </div>

      <div
        className={cn(
          "mt-8 overflow-hidden rounded-sheet border bg-raised shadow-raised transition-colors duration-150",
          focused ? "border-line-selected" : "border-line-control"
        )}
      >
        <div className="flex items-center gap-3 border-b border-line px-5">
          <Search className="h-5 w-5 shrink-0 text-fg-subtle" />
          <input
            ref={searchRef}
            type="search"
            value={g.query}
            onChange={(e) => g.setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={g.loading ? "Search icons" : `Search ${g.icons.length.toLocaleString()} icons by name or category`}
            aria-label="Search icons"
            aria-controls="spotlight-results"
            className="h-16 min-w-0 flex-1 bg-transparent text-lg text-fg placeholder:text-fg-subtle focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          <StyleSwitch g={g} />
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-2.5">
          {(["all", "hover", "click", "loop"] as TriggerFilter[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => g.setTrigger(t)}
              aria-pressed={g.trigger === t}
              className={cn(
                "h-7 rounded-md px-2.5 text-xs font-medium capitalize transition-colors duration-150",
                g.trigger === t ? "bg-track text-fg" : "text-fg-muted hover:text-fg"
              )}
            >
              {t === "all" ? "Any trigger" : t}
            </button>
          ))}
          <span className="ml-auto">
            <ResultCount g={g} className="text-xs" />
          </span>
        </div>

        <div className="grid h-[min(480px,calc(100vh-450px))] min-h-[280px] grid-cols-1 md:grid-cols-[minmax(0,1fr)_340px]">
          <div ref={listRef} id="spotlight-results" role="listbox" aria-label="Results" className="min-h-0 overflow-y-auto p-2">
            {g.filtered.slice(0, 200).map((i) => (
              <IconRow
                key={i.id}
                icon={i}
                variant={g.variant}
                animation={g.animations[i.id]}
                selected={i.id === icon?.id}
                onSelect={() => g.setSelectedId(i.id)}
                paused={g.paused}
              />
            ))}
            {!g.loading && g.filtered.length === 0 && (
              <div className="p-6 text-center text-sm text-fg-muted">
                Nothing matches “{g.query}”.{" "}
                <button type="button" onClick={g.reset} className="font-medium text-fg-accent hover:underline">
                  Clear filters
                </button>
              </div>
            )}
          </div>
          <div className="hidden min-h-0 overflow-y-auto border-l border-line p-5 md:block">
            <IconDetail g={g} icon={icon} stageClassName="h-44" compact />
          </div>
        </div>

        <div className="flex items-center gap-4 border-t border-line bg-tile px-5 py-2.5 text-xs text-fg-muted">
          <span className="flex items-center gap-1">
            <ArrowUp className="h-3.5 w-3.5" />
            <ArrowDown className="h-3.5 w-3.5" /> move
          </span>
          <span className="flex items-center gap-1">
            <CornerDownLeft className="h-3.5 w-3.5" /> {copied ? "copied!" : "copy component"}
          </span>
          {icon && (
            <Link href={detailUrl(icon)} className="ml-auto font-medium text-fg-accent hover:underline">
              Open {icon.name} in Studio
            </Link>
          )}
          {!canCopy && icon && <span className="text-fg-subtle">No motion to export yet</span>}
        </div>
      </div>
    </div>
  );
}
