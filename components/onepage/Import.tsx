"use client";

import { AnimatePresence, motion } from "motion/react";
import React, { useEffect, useRef, useState } from "react";
import { Combobox } from "@/components/ui/Dropdown";
import { LiveIcon, type LiveIconHandle, type RenderPath } from "@/components/icon/LiveIcon";
import type { Gallery } from "@/components/gallery/useGallery";
import { type ImportFile, type ImportPreviewFile, type ImportResult } from "@/lib/import/types";
import { RECIPES } from "@/lib/motion/recipes";
import { MOTION_SKILLS, MOTION_SKILL_IDS } from "@/lib/motion/skills";
import type { MotionSpec } from "@/lib/motion/types";
import { cn } from "@/lib/utils/cn";
import { Icon, type IconType } from "@/components/ui/brand-icons";
import { RailHeading, RailItem } from "./Library";
import { Label, Pressable, ScrollArea, Segmented, Swap, Ticker } from "./micro";
import { useSprings } from "./physics";
import { IMPORT_STEPS, type ImportDraft, type ImportStep, type ReviewFilter } from "./useImportDraft";
import type { OnePage } from "./useOnePage";

const STEP_ICONS: IconType[] = [Icon.importIcons, Icon.review];
const field = "h-11 w-full rounded-xl border border-line-control bg-tile px-3.5 text-[13px] text-fg outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-fg-muted focus:border-line-selected focus:bg-app focus:shadow-[0_0_0_4px_rgb(var(--lc-accent-rgb)/0.12)] disabled:opacity-60";

/* ================================================================== Handoff */

/** After an import, open the new pack in Library or Review once the library has reloaded with it. */
export function useImportHandoff(g: Gallery, s: OnePage) {
  const [destination, setDestination] = useState<{ result: ImportResult; view: "library" | "review" } | null>(null);
  useEffect(() => {
    if (!destination || g.loading || !g.libraries.some((pack) => pack.id === destination.result.library.id)) return;
    s.clearFilters();
    g.setLibrary(destination.result.library.id);
    g.setVariant(destination.result.style);
    s.setActiveId(null);
    s.setStatus(destination.view === "review" ? "auto" : "all");
    s.setView(destination.view);
    setDestination(null);
  }, [destination, g, s]);
  return (result: ImportResult, view: "library" | "review") => setDestination({ result, view });
}

/* ================================================================== Rail */

/** Left module in Import: where you are in the import, and which pack it is going into. */
export function ImportRail({ d }: { d: ImportDraft }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <ScrollArea className="min-h-0 flex-1" contentClassName="px-2.5 pb-16 pt-4">
        <RailHeading first>Import</RailHeading>
        <nav aria-label="Import steps">
          {IMPORT_STEPS.map((item, index) => {
            const done = d.result ? true : d.step > index;
            return (
              <RailItem key={item.title} group="import-step" active={!d.result && d.step === index} icon={done ? Icon.check : STEP_ICONS[index]} label={item.title}
                count={index === 0 && d.files.length ? d.files.length : index === 1 && d.preview && !d.checking && d.files.length ? d.ready : undefined} disabled={!d.canReach(index as ImportStep)} onClick={() => d.goTo(index as ImportStep)} />
            );
          })}
        </nav>

        <RailHeading>Goes into</RailHeading>
        <RailItem group="import-pack" active={!d.libraryId} icon={Icon.importIcons} label="A new pack" disabled={!!d.result || !!d.busy} onClick={() => d.setDestination("")} />
        {d.uploadedPacks.map((pack) => (
          <RailItem key={pack.id} group="import-pack" active={d.libraryId === pack.id} icon={Icon.library} label={pack.name} count={pack.iconCount}
            disabled={!!d.result || !!d.busy} title={`Add these icons to ${pack.name}`} onClick={() => d.setDestination(pack.id)} />
        ))}

        <RailHeading>Built in</RailHeading>
        {d.libraries.filter((pack) => pack.source !== "upload").map((pack) => (
          <RailItem key={pack.id} group="import-builtin" active={false} icon={Icon.library} label={pack.name} count={pack.iconCount} disabled title="The built-in library cannot be imported into" onClick={() => {}} />
        ))}
      </ScrollArea>
    </div>
  );
}

/* ================================================================== Tiles */

function Artwork({ paths, spec, size, play, handle }: { paths: RenderPath[] | undefined; spec: MotionSpec | null; size: number; play?: boolean; handle?: React.RefObject<LiveIconHandle> }) {
  const local = useRef<LiveIconHandle>(null);
  const ref = handle ?? local;
  useEffect(() => {
    if (play === undefined) return;
    if (play) ref.current?.startAnimation();
    else ref.current?.stopAnimation();
  }, [play, ref]);
  if (!paths?.length) return <Icon.code size={Math.min(size, 22)} className="text-fg-subtle" />;
  return <LiveIcon ref={ref} paths={paths} spec={spec} size={size} />;
}

/** One file in the import review grid, drawn like a Library tile. */
function FileTile({ file, name, paths, selected, index, onSelect }: { file: ImportPreviewFile; name: string; paths: RenderPath[] | undefined; selected: boolean; index: number; onSelect: () => void }) {
  const [hover, setHover] = useState(false);
  const [lift, setLift] = useState(false);
  const [pressed, setPressed] = useState(false);
  const { tap, glide, reduced } = useSprings();
  return (
    <div data-key={file.key} className="op-tile group relative min-w-0" onMouseEnter={() => { setHover(true); setLift(true); }} onMouseLeave={() => { setHover(false); setLift(false); setPressed(false); }}
      onFocus={() => setHover(true)} onBlur={() => setHover(false)}>
      <motion.div className="op-tile-face pointer-events-none absolute inset-0 flex flex-col" style={{ animationDelay: `${Math.min(index, 14) * 8}ms` }}
        initial={false} animate={{ y: lift && !pressed && !reduced ? -2 : 0, scale: pressed ? 0.96 : 1 }} transition={tap}>
        <span className={cn("absolute inset-0 rounded-[14px] border transition-colors duration-150", selected ? "border-transparent bg-accent-subtle" : file.error ? "border-warning/50 bg-app" : "border-line bg-app group-hover:border-line-hover group-hover:shadow-xs")} />
        {selected && <motion.span layoutId="op-import-selection" transition={glide} style={{ borderRadius: 14 }} className="absolute inset-0 ring-2 ring-inset ring-accent" />}
        {(file.error || file.category === "Uncategorized") && <span title={file.error ? "Needs attention" : "No use case yet"} className={cn("absolute left-3 top-3 h-1.5 w-1.5 rounded-full", file.error ? "bg-warning" : "bg-fg-subtle")} />}
        <div className={cn("relative flex flex-1 items-center justify-center pt-3", selected ? "text-fg-accent" : "text-fg")}>
          {file.error ? <Icon.warning size={22} className="text-warning" /> : <Artwork paths={paths} spec={file.motion ?? null} size={30} play={hover} />}
        </div>
        <span className={cn("relative truncate px-2.5 text-center text-[11px]", selected ? "font-medium text-fg-accent" : "text-fg-muted")}>{name}</span>
        <span className="relative truncate px-2.5 pb-2.5 text-center text-[10px] text-fg-subtle">{file.error ? "File issue" : file.skipped ? "Already imported" : file.category}</span>
      </motion.div>
      <button type="button" aria-label={`${name}: ${file.error ? "file issue" : file.category}${file.skipped ? ", already imported" : ""}`} aria-pressed={selected} title={file.filename} onClick={onSelect}
        onPointerDown={() => setPressed(true)} onPointerUp={() => setPressed(false)} onPointerCancel={() => setPressed(false)}
        className="absolute inset-0 rounded-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent" />
    </div>
  );
}

const FILTERS: { value: ReviewFilter; label: string }[] = [{ value: "all", label: "All" }, { value: "issues", label: "Issues" }, { value: "uncategorized", label: "Unsorted" }, { value: "skipped", label: "In pack" }];

/* ================================================================== Centre */

const spinner = (size = 14) => <motion.span className="inline-flex" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.9, ease: "linear" }}><Icon.replay size={size} /></motion.span>;

/** Hidden folder and file pickers, opened from any button. */
function usePickers(d: ImportDraft) {
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const inputs = (
    <>
      <input ref={fileInput} type="file" accept=".svg,image/svg+xml" multiple className="hidden" onChange={(e) => { void d.addFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
      <input ref={folderInput} type="file" multiple {...{ webkitdirectory: "", directory: "" }} className="hidden"
        onChange={(e) => { const svgs = Array.from(e.target.files ?? []).filter((f) => /\.svg$/i.test(f.name)); if (!svgs.length) d.setError("That folder contains no SVG files."); else void d.addFiles(svgs); e.target.value = ""; }} />
    </>
  );
  return { inputs, chooseFolder: () => folderInput.current?.click(), chooseFiles: () => fileInput.current?.click() };
}

type Group = ImportDraft["groups"][number];

/** One use case: a quiet, editable heading over its icons. */
function UseCaseSection({ d, s, group, gridStyle, offset }: { d: ImportDraft; s: OnePage; group: Group; gridStyle?: React.CSSProperties; offset: number }) {
  const rows = d.rows.filter((r) => group.keys.includes(r.key));
  const pending = d.filter === "all" ? group.keys.filter((k) => !d.reviewed.some((r) => r.key === k)) : [];
  if (!rows.length && !pending.length) return null;
  const locked = d.busy === "import";
  return (
    <section aria-label={`Use case ${group.name}`}>
      <div className="group/heading mb-2 flex items-center gap-2">
        <input aria-label={`Use case for folder ${group.folder}`} title="Rename this use case" maxLength={80} value={group.name} onChange={(e) => d.renameGroup(group.keys, e.target.value)} disabled={locked}
          size={Math.max(group.name.length, 4)}
          className="-ml-1.5 h-7 min-w-0 max-w-full rounded-md bg-transparent px-1.5 text-[13px] font-semibold text-fg outline-none transition-colors hover:bg-tile focus:bg-tile focus:ring-2 focus:ring-accent" />
        <span className="font-mono text-[11px] tabular-nums text-fg-subtle">{group.count}</span>
        <Pressable iconOnly size="sm" tone="ghost" aria-label={`Remove ${group.name} from this import`} className="ml-auto opacity-0 transition-opacity focus-visible:opacity-100 group-hover/heading:opacity-100" onClick={() => d.removeGroup(group.keys)} disabled={locked}><Icon.close size={13} /></Pressable>
      </div>
      <div className="op-grid" style={gridStyle}>
        {rows.map((file, index) => (
          <FileTile key={file.key} file={file} name={d.displayName(file)} paths={d.artwork[file.key]} selected={file.key === d.selectedKey} index={offset + index}
            onSelect={() => { d.setSelectedKey(file.key); s.setSheetOpen(true); }} />
        ))}
        {pending.map((key) => <div key={key} aria-hidden className="op-tile-skeleton rounded-[14px]" />)}
      </div>
    </section>
  );
}

/** A few of the new icons, each playing its motion in turn. */
function Showcase({ d }: { d: ImportDraft }) {
  const shown = d.reviewed.filter((f) => !f.error && !f.skipped).slice(0, 8);
  return (
    <div className="flex flex-wrap justify-center gap-1.5">
      {shown.map((file, i) => <ShowcaseIcon key={file.key} paths={d.artwork[file.key]} spec={file.motion ?? null} delay={300 + i * 110} />)}
    </div>
  );
}

function ShowcaseIcon({ paths, spec, delay }: { paths: RenderPath[] | undefined; spec: MotionSpec | null; delay: number }) {
  const handle = useRef<LiveIconHandle>(null);
  const { band, reduced } = useSprings();
  useEffect(() => {
    const t = window.setTimeout(() => handle.current?.replay(), delay);
    return () => window.clearTimeout(t);
  }, [delay]);
  return (
    <motion.button type="button" aria-label="Replay motion" onMouseEnter={() => handle.current?.replay()} onClick={() => handle.current?.replay()}
      className="flex h-11 w-11 items-center justify-center rounded-xl text-fg transition-colors hover:bg-tile focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...band, delay: delay / 1000 - 0.2 }}>
      <Artwork paths={paths} spec={spec} size={24} handle={handle} />
    </motion.button>
  );
}

/** Centred empty and done states, drawn like the Library's empty state. */
function Centred({ icon: StateIcon, busy, title, children, action, bob }: { icon: IconType; busy?: boolean; title: string; children: React.ReactNode; action?: React.ReactNode; bob?: boolean }) {
  const { reduced } = useSprings();
  return (
    <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 px-8 py-10 text-center">
      <motion.span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-subtle text-fg-accent"
        animate={bob && !reduced ? { y: [0, -5, 0] } : undefined} transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}>
        <Swap id={busy ? "busy" : "idle"}>{busy ? spinner(20) : <StateIcon size={22} />}</Swap>
      </motion.span>
      <h2 className="text-sm font-semibold">{title}</h2>
      <div className="max-w-[340px] text-[13px] leading-relaxed text-fg-muted">{children}</div>
      {action}
    </div>
  );
}

/** Import centre module: an empty state to drop into, then the icons grouped by use case. */
export function ImportCentre({ d, s, cols, railVisible, onOpenPack }: { d: ImportDraft; s: OnePage; cols: number | null; railVisible: boolean; onOpenPack: (result: ImportResult, view: "library" | "review") => void }) {
  const { band, reduced } = useSprings();
  const [dragging, setDragging] = useState(false);
  const pick = usePickers(d);
  const gridStyle = cols ? { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined;
  const importing = d.busy === "import";
  const locked = importing || d.busy === "reading";
  const reviewing = !d.result && d.step === 1;
  const canImport = reviewing && !d.checking && !d.busy && d.ready > 0 && d.nameReady && d.enabled;
  const offsets = d.groups.reduce<number[]>((acc, g, i) => [...acc, (acc[i] ?? 0) + g.count], [0]);
  const shownGroups = d.groups.filter((g) => d.filter === "all" || d.rows.some((r) => g.keys.includes(r.key)));
  const count = (f: ReviewFilter) => (f === "all" ? d.files.length : f === "issues" ? d.issues : f === "skipped" ? d.skipped : d.uncategorized);
  const filters = FILTERS.filter((f) => f.value === "all" || f.value === d.filter || count(f.value) > 0);

  // The whole working area takes drops, so there is no separate drop box once icons are in.
  const dropProps = d.result ? {} : {
    onDragOver: (event: React.DragEvent) => { event.preventDefault(); if (!locked) setDragging(true); },
    onDragLeave: (event: React.DragEvent) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false); },
    onDrop: (event: React.DragEvent) => { event.preventDefault(); setDragging(false); if (!locked) void d.addDrop(event.dataTransfer); },
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      {pick.inputs}
      {/* Header */}
      <div className="flex min-h-[68px] shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line px-5 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {reviewing && <Pressable iconOnly tone="outline" aria-label="Back to adding icons" onClick={() => d.goTo(0)} disabled={importing}><Icon.back size={15} /></Pressable>}
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold tracking-tight">{d.result ? `${d.result.library.name} is in` : reviewing && d.destinationName ? d.destinationName : "Import an icon pack"}</h1>
            <p className="mt-0.5 truncate text-xs text-fg-muted">{d.result ? "Your pack is ready in the Library." : reviewing ? `${d.groups.length} use ${d.groups.length === 1 ? "case" : "cases"} · ${d.files.length} ${d.files.length === 1 ? "icon" : "icons"}` : IMPORT_STEPS[0].hint}</p>
          </div>
        </div>
        {reviewing ? (
          <div className="flex items-center gap-2">
            {filters.length > 1 && (
              <Segmented size="sm" label="Filter the review" value={d.filter} onChange={d.setFilter}
                options={filters.map((f) => ({ value: f.value, label: <span className="whitespace-nowrap">{f.label}<span className="ml-1.5 font-mono text-[10px] opacity-60">{count(f.value)}</span></span> }))} />
            )}
            <Pressable size="sm" tone="outline" onClick={pick.chooseFolder} disabled={locked}><Icon.importIcons size={13} />Add</Pressable>
          </div>
        ) : !d.result && (
          <span className={cn("shrink-0 rounded-md bg-track px-2 py-1 font-mono text-[11px] text-fg-muted", railVisible && "lg:hidden")}>Step {d.step + 1} / {IMPORT_STEPS.length}</span>
        )}
      </div>

      {/* Working area */}
      <div className="relative min-h-0 flex-1" {...dropProps}>
        <ScrollArea className="h-full" contentClassName="min-h-full px-5 pb-6 pt-5">
          <AnimatePresence initial={false}>
            {d.error && (
              <motion.div key="error" role="alert" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={band}
                className="mb-4 flex items-start gap-3 rounded-[14px] border border-line-control bg-tile px-4 py-3 text-[13px]">
                <Icon.warning size={16} className="mt-0.5 shrink-0 text-warning" />
                <span className="flex-1 leading-relaxed">{d.error}</span>
                {!d.enabled && d.loaded && <Pressable size="sm" tone="outline" onClick={d.retryLoad}>Retry</Pressable>}
                <Pressable iconOnly size="sm" aria-label="Dismiss" onClick={() => d.setError("")}><Icon.close size={13} /></Pressable>
              </motion.div>
            )}
          </AnimatePresence>
          {d.loaded && !d.enabled && !d.error && (
            <p role="status" className="mb-4 rounded-[14px] border border-line bg-tile px-4 py-3 text-[13px] text-fg-muted">Importing saves into the project, so it only works on the local development server.</p>
          )}

          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={d.result ? "done" : d.step} initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={band}>
              {d.result ? (
                <Centred icon={Icon.approve} title={`${d.result.existingPack ? "Updated" : "Meet"} ${d.result.library.name}`}
                  action={<div className="mt-1 flex flex-col items-center gap-4"><Showcase d={d} /><Pressable tone="outline" onClick={d.reset}><Icon.importIcons size={14} />Import another pack</Pressable></div>}>
                  {d.result.variantCount} {d.result.variantCount === 1 ? "icon" : "icons"} added across {d.result.categories.length} use {d.result.categories.length === 1 ? "case" : "cases"}, with motion marked Auto until you review it.
                  {d.issues > 0 && ` ${d.issues} with issues ${d.issues === 1 ? "was" : "were"} left out.`}
                </Centred>
              ) : d.step === 0 ? (
                <Centred icon={Icon.importIcons} busy={d.busy === "reading"} bob={!d.files.length} title={d.busy === "reading" ? "Reading your icons…" : "Drop an icon pack folder"}
                  action={<>
                    <div className="mt-1 flex flex-wrap justify-center gap-2">
                      <Pressable tone="primary" onClick={pick.chooseFolder} disabled={locked || !d.enabled}><Icon.library size={14} />Choose a folder</Pressable>
                      <Pressable tone="outline" onClick={pick.chooseFiles} disabled={locked || !d.enabled}>Choose SVG files</Pressable>
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-fg-subtle">Basil Icons / Communication / message.svg</p>
                  </>}>
                  {d.files.length ? `${d.files.length} ${d.files.length === 1 ? "icon" : "icons"} added. Drop more, or continue to check them.` : "Folders inside it become use cases, and each icon gets motion as it lands."}
                </Centred>
              ) : shownGroups.length === 0 ? (
                <Centred icon={Icon.noResults} title="Nothing in this filter" action={<Pressable tone="outline" onClick={() => d.setFilter("all")}>Show all</Pressable>}>Every icon here is fine on this count.</Centred>
              ) : (
                <div className="space-y-6">
                  {shownGroups.map((group) => (
                    <UseCaseSection key={group.folder} d={d} s={s} group={group} gridStyle={gridStyle} offset={offsets[d.groups.indexOf(group)] ?? 0} />
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </ScrollArea>
        <AnimatePresence>
          {dragging && (
            <motion.div key="drop" aria-hidden className="pointer-events-none absolute inset-2 flex items-center justify-center rounded-2xl border-2 border-dashed border-accent bg-accent-subtle/60"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
              <span className="rounded-lg bg-app px-3 py-1.5 text-xs font-medium text-fg-accent shadow-xs">Drop to add</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer: a status line on the left, the step's one main action on the right */}
      <div className="flex h-14 shrink-0 items-center justify-end gap-2 border-t border-line px-5">
        <span className="mr-auto flex min-w-0 items-center gap-2 truncate pl-1 text-[11px] text-fg-muted">
          {reviewing && d.checking && <span className="text-fg-accent">{spinner(12)}</span>}
          {d.result ? "Imported icons are marked Auto until you review them."
            : !reviewing ? "Nothing is saved until you import."
            : d.checking ? "Checking icons…"
            : <span className="truncate"><span className="font-mono tabular-nums text-fg">{d.ready}</span> of {d.files.length} ready{d.issues > 0 && <span className="text-warning"> · {d.issues} left out</span>}{d.skipped > 0 && ` · ${d.skipped} already in pack`}</span>}
        </span>
        {d.result ? (
          <>
            <Pressable tone="outline" onClick={() => onOpenPack(d.result!, "review")}><Icon.review size={14} />Review its motion</Pressable>
            <Pressable tone="primary" onClick={() => onOpenPack(d.result!, "library")}>Open the pack<Icon.forward size={14} /></Pressable>
          </>
        ) : d.step === 0 ? (
          <Pressable tone="primary" onClick={() => d.goTo(1)} disabled={!d.files.length || !!d.busy}>Continue<Icon.forward size={14} /></Pressable>
        ) : (
          <Pressable tone="primary" onClick={d.importPack} disabled={!canImport}>
            <Swap id={importing ? "busy" : "idle"}>{importing ? spinner() : <Icon.importIcons size={14} />}</Swap>
            {importing ? "Importing…" : !d.nameReady ? "Name the pack" : d.ready || d.checking ? `Import ${d.ready || ""} ${d.ready === 1 ? "icon" : "icons"}` : "Nothing new to import"}
          </Pressable>
        )}
      </div>
    </div>
  );
}

/* ================================================================== Inspector */

const HOW_IT_WORKS = [
  { icon: Icon.library, title: "Kept together", text: "The same pack name always adds to the same collection. Existing icons are skipped." },
  { icon: Icon.shapes, title: "Sorted by use case", text: "Folder names become use cases. Rename a whole folder here or a use case later in the Library." },
  { icon: Icon.motion, title: "Given motion", text: "Each icon gets a starter gesture picked from its name and shape, marked Auto until you review it." },
];

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex items-baseline justify-between gap-3 py-1.5 text-xs"><span className="text-fg-muted">{label}</span><span className="min-w-0 truncate text-right font-medium">{children}</span></div>;
}

function FileInspector({ d, file, source }: { d: ImportDraft; file: ImportPreviewFile; source: ImportFile }) {
  const handle = useRef<LiveIconHandle>(null);
  const busy = !!d.busy;
  const parts = file.motion?.parts ?? [];
  useEffect(() => {
    const t = window.setTimeout(() => handle.current?.replay(), 260);
    return () => window.clearTimeout(t);
  }, [file.key, file.motion]);
  return (
    <div className="space-y-5">
      <div>
        <button type="button" aria-label={`Replay ${d.displayName(file)} motion`} disabled={!!file.error} onClick={() => handle.current?.replay()}
          onMouseEnter={() => handle.current?.startAnimation()} onMouseLeave={() => handle.current?.stopAnimation()}
          className="canvas-dots flex h-[172px] w-full items-center justify-center rounded-xl border border-line text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none">
          {file.error ? <Icon.warning size={28} className="text-warning" /> : <Artwork paths={d.artwork[file.key]} spec={file.motion ?? null} size={84} handle={handle} />}
        </button>
        <p className="mt-2 truncate text-[11px] text-fg-subtle" title={file.filename}>{file.filename}</p>
      </div>
      {file.error && (
        <p role="alert" className="flex items-start gap-2 rounded-[10px] border border-line-control bg-tile px-3 py-2.5 text-xs leading-relaxed"><Icon.warning size={14} className="mt-0.5 shrink-0 text-warning" />{file.error}</p>
      )}
      <div>
        <Label>Icon name</Label>
        <input aria-label={`Icon name for ${file.filename}`} value={d.displayName(file)} maxLength={80} onChange={(e) => d.editFile(file.key, { name: e.target.value })} className={cn(field, "h-10")} disabled={busy} />
      </div>
      <div>
        <Label>Style</Label>
        <Segmented label={`Style for ${file.filename}`} className="flex w-full" value={source.variant ?? file.variant} onChange={(variant) => d.editFile(file.key, { variant })}
          options={[{ value: "Lined", label: "Lined", disabled: busy }, { value: "Filled", label: "Filled", disabled: busy }]} />
      </div>
      <div>
        <Label aside={source.category ? "Chosen by you" : undefined}>Use case</Label>
        <input aria-label={`Use case for ${file.filename}`} className={cn(field, "h-10")} maxLength={80} value={source.category ?? file.category} onChange={(e) => d.editFile(file.key, { category: e.target.value })} disabled={busy} />
        <p className="mt-2 break-words text-[11px] leading-relaxed text-fg-muted">{d.destinationName} / {source.category ?? file.category} / {d.displayName(file)}</p>
        {file.skipped && <p className="mt-2 text-xs text-fg-accent">Already in this pack. This file will be skipped.</p>}
        {!source.category && !file.error && <p className="mt-2 text-[11px] leading-relaxed text-fg-muted">{file.categoryReason}</p>}
      </div>
      {!file.error && (
        <div>
          <Label aside="Auto · not reviewed">Suggested motion</Label>
          <div className="space-y-1.5">
            {parts.map((part) => (
              <div key={part.id} className="flex h-9 items-center justify-between gap-2 rounded-[10px] border border-line bg-tile px-3 text-xs">
                <span className="min-w-0 truncate">{part.label}</span><span className="shrink-0 text-fg-accent">{RECIPES[part.recipe].label}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-fg-muted">Plays on {file.motion?.trigger}. You can tune it in Studio or approve it in Review once the pack is in.</p>
        </div>
      )}
      <Pressable size="sm" tone="outline" onClick={() => d.removeFile(file.key)} disabled={busy}><Icon.close size={13} />Remove from this import</Pressable>
    </div>
  );
}

/** Right module in Import: the selected file while reviewing, otherwise a running summary of the import. */
export function ImportInspector({ d, onClose }: { d: ImportDraft; onClose?: () => void }) {
  const { band, reduced } = useSprings();
  const file = !d.result && d.step === 1 ? d.selected : null;
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className={cn("flex h-[52px] shrink-0 items-center justify-between border-b border-line pl-4", file || onClose ? "pr-2" : "pr-4")}>
        <span className="flex min-w-0 items-center gap-2 text-xs font-semibold">
          {file ? <Icon.tune size={14} className="shrink-0 text-fg-muted" /> : <Icon.info size={14} className="shrink-0 text-fg-muted" />}
          <span className="truncate">{file ? "File details" : d.result ? "Imported" : "Pack setup"}</span>
        </span>
        <div className="flex items-center">
          {file && <Pressable iconOnly size="sm" className="max-lg:h-10 max-lg:w-10" aria-label="Back to the import summary" onClick={() => d.setSelectedKey(null)}><Icon.back size={15} /></Pressable>}
          {onClose && <Pressable iconOnly size="sm" aria-label="Close panel" className="op-close-inspector max-lg:h-10 max-lg:w-10" onClick={onClose}><Icon.close size={15} /></Pressable>}
        </div>
      </div>
      <ScrollArea className="min-h-0 flex-1" contentClassName="p-4">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={file ? file.key : "summary"} initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={band}>
            {file && d.selectedSource ? <FileInspector d={d} file={file} source={d.selectedSource} /> : (
              <div className="space-y-5">
                {!d.result && (
                  <>
                    <div>
                      <Label aside={d.matchingPack ? <span className="text-fg-accent">Adds to this pack</span> : d.packName && !d.nameReady ? <span className="text-warning">Needs a name</span> : undefined}>Pack name</Label>
                      <Combobox id="pack-name" aria-label="Icon pack name" maxLength={80} value={d.packName} onValueChange={d.setPackName} className={cn(field, "h-10")} placeholder="Taken from your folder" autoComplete="off" disabled={d.busy === "import"}
                        options={d.uploadedPacks.map((pack) => ({ value: pack.name, label: pack.name, icon: Icon.library, count: pack.iconCount, description: "Add to this pack" }))} />
                    </div>
                    <div>
                      <Label>Style</Label>
                      <Segmented label="Icon style" className="flex w-full" value={d.style} onChange={d.setStyle}
                        options={(["Lined", "Filled"] as const).map((v) => ({ value: v, label: v, disabled: d.busy === "import" }))} />
                    </div>
                    <div>
                      <Label aside={d.matchingPack?.motionSkill ? "Remembered" : undefined}>Motion</Label>
                      <Segmented label="Motion skill" className="flex w-full" value={d.motionSkill} onChange={d.setMotionSkill}
                        options={MOTION_SKILL_IDS.map((id) => ({ value: id, label: MOTION_SKILLS[id].name, disabled: d.busy === "import" }))} />
                      <p className="mt-2 text-[11px] leading-relaxed text-fg-muted">{MOTION_SKILLS[d.motionSkill].summary}</p>
                    </div>
                  </>
                )}
                {(d.files.length > 0 || d.result) && (
                  <div className="rounded-xl border border-line px-3.5 py-2.5">
                    <Row label="Goes into">{(d.result ? d.result.existingPack : !!d.libraryId) ? "Existing pack" : "A new pack"}</Row>
                    <Row label="Use cases">{d.result ? d.result.categories.length : d.groups.length}</Row>
                    {d.result ? <Row label="Imported">{d.result.variantCount} icons</Row> : <>
                      <Row label="Ready">{d.checking ? <span className="font-normal text-fg-subtle">Checking…</span> : <Ticker value={d.ready} />}</Row>
                      {d.issues > 0 && <Row label="Left out"><span className="text-warning">{d.issues}</span></Row>}
                      {d.skipped > 0 && <Row label="Already in pack">{d.skipped}</Row>}
                    </>}
                  </div>
                )}
                {!d.files.length && !d.result && (
                  <ol className="space-y-3 border-t border-line pt-5">
                    {HOW_IT_WORKS.map(({ icon: ItemIcon, title, text }) => (
                      <li key={title} className="flex gap-2.5">
                        <ItemIcon size={14} className="mt-0.5 shrink-0 text-fg-muted" />
                        <span className="min-w-0"><span className="block text-xs font-medium">{title}</span><span className="mt-0.5 block text-[11px] leading-relaxed text-fg-muted">{text}</span></span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </ScrollArea>
    </div>
  );
}
