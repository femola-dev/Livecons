"use client";

import { AnimatePresence, motion } from "motion/react";
import React, { useEffect, useRef, useState } from "react";
import { Combobox } from "@/components/ui/Dropdown";
import { LiveIcon, type LiveIconHandle, type RenderPath } from "@/components/LiveIcon";
import type { Gallery } from "@/components/gallery/useGallery";
import { type ImportFile, type ImportPreviewFile, type ImportResult } from "@/lib/import/types";
import { RECIPES } from "@/lib/motion/recipes";
import type { MotionSpec } from "@/lib/motion/types";
import type { IconVariant } from "@/lib/types";
import { cn } from "@/lib/cn";
import { Icon, type IconType } from "./icons";
import { RailHeading, RailItem } from "./Library";
import { Label, Pressable, ScrollArea, Segmented, Swap, Ticker } from "./micro";
import { useSprings } from "./physics";
import { IMPORT_STEPS, type ImportDraft, type ImportStep, type ReviewFilter } from "./useImportDraft";
import type { OnePage } from "./useOnePage";

const STEP_ICONS: IconType[] = [Icon.shapes, Icon.importIcons, Icon.review];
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
                count={index === 1 && d.files.length ? d.files.length : index === 2 && d.preview && !d.dirty && d.files.length ? `${d.ready} ready` : undefined} disabled={!d.canReach(index as ImportStep)} onClick={() => d.goTo(index as ImportStep)} />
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

/** One file in the review grid. Same tile as the Library, so an import looks like the library it is about to join. */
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

/* ================================================================== Centre */

function StyleCard({ value, active, onChoose }: { value: IconVariant; active: boolean; onChoose: () => void }) {
  const { glide, tap } = useSprings();
  return (
    <motion.button type="button" role="radio" aria-checked={active} onClick={onChoose} whileTap={{ scale: 0.96 }} transition={tap}
      className="op-press group relative flex items-start gap-3 rounded-[14px] p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
      <span className={cn("absolute inset-0 rounded-[14px] border transition-colors duration-150", active ? "border-transparent bg-accent-subtle" : "border-line bg-app group-hover:border-line-hover")} />
      {active && <motion.span layoutId="op-import-style" transition={glide} style={{ borderRadius: 14 }} className="absolute inset-0 ring-2 ring-inset ring-accent" />}
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden className={cn("relative mt-0.5 shrink-0", active ? "text-fg-accent" : "text-fg-muted")}>
        <rect x="4" y="4" width="16" height="16" rx="4" fill={value === "Filled" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <span className="relative min-w-0">
        <span className={cn("block text-[13px] font-medium", active && "text-fg-accent")}>{value}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-fg-muted">{value === "Lined" ? "Outline and stroke icons" : "Solid and filled icons"}</span>
      </span>
    </motion.button>
  );
}

function UseCaseGroups({ d, review = false }: { d: ImportDraft; review?: boolean }) {
  return <section aria-label="Folder use cases" className="space-y-3">
    <div className="flex items-center justify-between gap-3">
      <div><h2 className="text-[13px] font-semibold">{review ? "Check your use cases" : "Your use cases"}{" "}<span className="ml-2 font-mono text-[11px] font-normal text-fg-muted">{d.groups.length}</span></h2><p className="mt-1 text-xs text-fg-muted">Inherited from folders. Edit a name to apply it to every icon inside.</p></div>
      {!review && <Pressable size="sm" onClick={d.clearFiles} disabled={!!d.busy}>Clear all</Pressable>}
    </div>
    <div className="overflow-hidden rounded-[14px] border border-line">
      {d.groups.map((group) => <div key={group.folder} className="flex items-start gap-3 border-b border-line p-3 last:border-b-0 sm:p-4">
        <span className="mt-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-accent-subtle text-fg-accent"><Icon.shapes size={17} /></span>
        <div className="min-w-0 flex-1">
          <label className="mb-1.5 flex flex-wrap items-baseline justify-between gap-1 text-[11px] text-fg-muted" htmlFor={`use-case-${group.keys[0]}`}><span className="truncate" title={group.folder}>From {group.folder === "Uncategorized" ? "loose SVG files" : group.folder}</span><span className="font-mono tabular-nums">{group.count} {group.count === 1 ? "SVG" : "SVGs"}</span></label>
          <input id={`use-case-${group.keys[0]}`} aria-label={`Use case for folder ${group.folder}`} maxLength={80} value={group.name} onChange={(e) => d.renameGroup(group.keys, e.target.value)} disabled={!!d.busy} className={cn(field, "h-10")} />
          <p className="mt-2 break-words text-[11px] leading-relaxed text-fg-muted">{d.destinationName} <span className="px-1 text-fg-subtle">/</span> {group.name || "Use case"} <span className="px-1 text-fg-subtle">/</span> {group.sample}</p>
          {group.mixed && <p className="mt-1 text-[11px] text-warning">Some icons have individual use cases. Editing this name will apply it to all {group.count} icons.</p>}
          {review && <p className="mt-1 text-[10px] text-fg-subtle">{d.preview?.existingCategories.includes(group.name) ? "Joins an existing use case" : "New use case"}</p>}
        </div>
        <Pressable iconOnly size="sm" aria-label={`Remove folder ${group.folder}`} onClick={() => d.removeGroup(group.keys)} disabled={!!d.busy}><Icon.close size={14} /></Pressable>
      </div>)}
    </div>
  </section>;
}

const FILTERS: { value: ReviewFilter; label: string }[] = [{ value: "all", label: "All" }, { value: "issues", label: "Issues" }, { value: "uncategorized", label: "Unsorted" }, { value: "skipped", label: "Already imported" }];

/**
 * Centre module in Import. One step at a time on the same surface the Library uses: a header that
 * says where you are (and holds the way back), the step's working area, and a footer that carries
 * the step's one main action. Review is a grid of tiles; picking one opens it in the inspector.
 */
export function ImportCentre({ d, s, cols, railVisible, onOpenPack }: { d: ImportDraft; s: OnePage; cols: number | null; railVisible: boolean; onOpenPack: (result: ImportResult, view: "library" | "review") => void }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const { band, reduced } = useSprings();
  const busy = !!d.busy;
  const gridStyle = cols ? { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined;
  const step = IMPORT_STEPS[d.step];

  const onDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setDragging(false);
    void d.addDrop(event.dataTransfer);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Header */}
      <div className="flex min-h-[68px] shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {/* Back lives up here, as in Studio, so nothing actionable sits in the footer's left corner. */}
          {!d.result && d.step > 0 && (
            <Pressable iconOnly tone="outline" aria-label={`Back to ${IMPORT_STEPS[d.step - 1].title}`} onClick={() => d.goTo((d.step - 1) as ImportStep)} disabled={busy}><Icon.back size={15} /></Pressable>
          )}
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold tracking-tight">{d.result ? `${d.result.library.name} is in` : "Import an icon pack"}</h1>
            <p className="mt-0.5 truncate text-xs text-fg-muted">{d.result ? "Your pack is ready in the Library." : step.hint}</p>
          </div>
        </div>
        {!d.result && (
          <span className={cn("shrink-0 rounded-md bg-track px-2 py-1 font-mono text-[11px] text-fg-muted", railVisible && "lg:hidden")}>Step {d.step + 1} / {IMPORT_STEPS.length}</span>
        )}
      </div>

      {/* Working area */}
      <ScrollArea className="min-h-0 flex-1" contentClassName="min-h-full px-5 pb-6 pt-5">
        <AnimatePresence initial={false}>
          {d.error && (
            <motion.div key="error" role="alert" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={band}
              className="mb-4 flex items-start gap-3 rounded-[14px] border border-line-control bg-tile px-4 py-3 text-[13px]">
              <Icon.warning size={16} className="mt-0.5 shrink-0 text-warning" />
              <span className="flex-1 leading-relaxed">{d.error}</span>
              {!d.enabled && d.loaded && <Pressable size="sm" tone="outline" onClick={d.retryLoad}>Retry</Pressable>}
            </motion.div>
          )}
        </AnimatePresence>
        {d.loaded && !d.enabled && !d.error && (
          <p role="status" className="mb-4 rounded-[14px] border border-line bg-tile px-4 py-3 text-[13px] text-fg-muted">Importing saves into the project, so it only works on the local development server.</p>
        )}

        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={d.result ? "done" : d.step} initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={band}>
            {d.result ? (
              <div className="mx-auto flex max-w-[520px] flex-col items-center gap-3 py-10 text-center">
                <motion.span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-subtle text-fg-accent" initial={reduced ? false : { scale: 0.4, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={band}>
                  <Icon.approve size={24} />
                </motion.span>
                <h2 className="text-lg font-semibold tracking-tight">{d.result.existingPack ? "Updated" : "Meet"} {d.result.library.name}</h2>
                <p className="text-[13px] leading-relaxed text-fg-muted">
                  <span className="font-medium text-fg">{d.result.variantCount} icon {d.result.variantCount === 1 ? "style" : "styles"} added</span> across {d.result.categories.length} use {d.result.categories.length === 1 ? "case" : "cases"}. {d.result.skippedCount > 0 && `${d.result.skippedCount} already imported ${d.result.skippedCount === 1 ? "file was" : "files were"} skipped.`}
                  {d.result.variantCount > 0 && " New icons have starter motion marked Auto, ready to review."} Rename any use case from the Library.
                </p>
                <div className="flex flex-wrap justify-center gap-1.5">{d.result.categories.map((c) => <span key={c} className="rounded-md bg-track px-2 py-1 text-[11px] text-fg-muted">{c}</span>)}</div>
                <Pressable className="mt-2" onClick={d.reset}><Icon.importIcons size={14} />Import another pack</Pressable>
              </div>
            ) : d.step === 0 ? (
              <form id="op-import-details" className="mx-auto max-w-[560px] space-y-6 py-2" onSubmit={(event) => { event.preventDefault(); if (d.nameReady && d.enabled) d.goTo(1); }}>
                <div>
                  <Label aside={d.libraryId ? "Adding to an existing pack" : "Required"}>Icon pack name</Label>
                  <Combobox id="pack-name" aria-label="Icon pack name" required maxLength={80} value={d.packName} onValueChange={d.setPackName} className={field} placeholder="e.g. Basic Icons" autoComplete="off"
                    options={d.uploadedPacks.map((pack) => ({ value: pack.name, label: pack.name, icon: Icon.library, count: pack.iconCount, description: `${pack.categories.length} use ${pack.categories.length === 1 ? "case" : "cases"} · Add to this pack` }))} />
                  <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-line bg-app p-3 text-xs leading-relaxed" role="status">
                    {d.matchingPack ? <Icon.check size={16} className="shrink-0 text-fg-accent" /> : <Icon.library size={16} className="shrink-0 text-fg-muted" />}
                    <span>{d.matchingPack ? <><strong className="font-medium text-fg">Adding to {d.matchingPack.name}</strong><span className="mt-0.5 block text-fg-muted">{d.matchingPack.iconCount} icons · {d.matchingPack.categories.length} use {d.matchingPack.categories.length === 1 ? "case" : "cases"}. New folders join this pack; existing icons are skipped.</span></> : <><strong className="font-medium text-fg">{d.destinationName ? "A new pack in your library" : "Start a pack or continue one"}</strong><span className="mt-0.5 block text-fg-muted">Use the same pack name next time to add more use cases.</span></>}</span>
                  </div>
                </div>
                <div>
                  <Label aside="Required">Icon style</Label>
                  <div role="radiogroup" aria-label="Icon style" className="grid grid-cols-2 gap-2.5">
                    {(["Lined", "Filled"] as const).map((value) => <StyleCard key={value} value={value} active={d.style === value} onChoose={() => d.setStyle(value)} />)}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-fg-muted">All icons in this import use this style. Add another style in a separate import, or change individual icons in review.</p>
                </div>
                <div className="rounded-[14px] border border-line p-4">
                  <span className="flex items-center gap-2 text-xs font-medium"><Icon.shapes size={15} className="text-fg-accent" />Your folders set the use cases</span>
                  <p className="mt-2 text-xs leading-relaxed text-fg-muted">Select folders such as Communication and Navigation. Their names become use cases you can rename at any time.</p>
                  <p className="mt-3 break-words rounded-lg bg-tile px-3 py-2.5 text-xs"><span className="font-medium">{d.destinationName || "Basic Icons"}</span><span className="px-1.5 text-fg-subtle">/</span>Communication<span className="px-1.5 text-fg-subtle">/</span>Message</p>
                </div>
              </form>
            ) : d.step === 1 ? (
              <div className="space-y-5">
                <div onDragOver={(event) => { event.preventDefault(); if (!busy) setDragging(true); }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false); }} onDrop={onDrop}
                  className={cn("canvas-dots flex flex-col items-center rounded-2xl border px-4 py-10 text-center transition-colors duration-150", dragging ? "border-line-selected" : "border-line")}>
                  <motion.span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-app text-fg-accent shadow-xs" animate={dragging && !reduced ? { y: -6, scale: 1.08 } : { y: 0, scale: 1 }} transition={band}>
                    <Icon.importIcons size={22} />
                  </motion.span>
                  <p className="text-sm font-semibold">{dragging ? "Let go to add them" : "Drop your use-case folders here"}</p>
                  <p className="mt-1 max-w-[360px] text-xs leading-relaxed text-fg-muted">Drop several folders together, or choose a folder and keep adding. Subfolders keep their own use-case names.</p>
                  <p className="mt-2 text-[11px] text-fg-subtle">Up to 500 SVGs · 256 KB each · 10 MB total</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <Pressable tone="primary" onClick={() => folderInput.current?.click()} disabled={busy}><Icon.library size={14} />{d.files.length ? "Add another folder" : "Choose a folder"}</Pressable>
                    <Pressable tone="outline" onClick={() => fileInput.current?.click()} disabled={busy}>Choose SVG files</Pressable>
                  </div>
                </div>
                <input ref={fileInput} type="file" accept=".svg,image/svg+xml" multiple className="hidden" onChange={(e) => { void d.addFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
                <input ref={folderInput} type="file" multiple {...{ webkitdirectory: "", directory: "" }} className="hidden"
                  onChange={(e) => { const svgs = Array.from(e.target.files ?? []).filter((f) => /\.svg$/i.test(f.name)); if (!svgs.length) d.setError("That folder contains no SVG files."); else void d.addFiles(svgs); e.target.value = ""; }} />
                {d.files.length > 0 && <UseCaseGroups d={d} />}

              </div>
            ) : (
              <div>
                <div className="mb-5 space-y-4">
                  <div role="status" className="flex items-start gap-3 rounded-xl border border-line bg-tile p-3.5 text-xs leading-relaxed">
                    <Icon.library size={17} className="mt-0.5 shrink-0 text-fg-accent" />
                    <div><p className="font-medium">{d.preview?.existingPack ? `Adding to ${d.preview.packName}` : `Creating ${d.preview?.packName}`}</p><p className="mt-0.5 text-fg-muted">{d.ready} {d.ready === 1 ? "file" : "files"} ready to add · {d.skipped} already imported · {d.issues} issues. Existing icons and saved motion are kept.</p></div>
                  </div>
                  <UseCaseGroups d={d} review />
                </div>
                <div className="mb-3 flex min-h-9 flex-wrap items-center justify-between gap-2">
                  <Segmented size="sm" label="Filter the review" value={d.filter} onChange={d.setFilter}
                    options={FILTERS.map((f) => ({ ...f, label: <span className="whitespace-nowrap">{f.label}{" "}<span className="ml-1.5 font-mono text-[10px] opacity-70">{f.value === "all" ? d.reviewed.length : f.value === "issues" ? d.issues : f.value === "skipped" ? d.skipped : d.uncategorized}</span></span> }))} />
                  <span className="text-[11px] text-fg-muted">{d.dirty ? "You changed something. Update the preview to re-check it." : d.issues ? "Fix or remove the flagged files to import. Nothing is saved yet." : d.ready === 0 ? "These files are already in the pack. Add more folders or finish." : "Hover a new icon to play its motion. Pick one to edit it."}</span>
                </div>
                {d.rows.length === 0 ? (
                  <p className="rounded-[14px] bg-tile px-6 py-10 text-center text-[13px] text-fg-muted">{d.files.length === 0 ? "No files left. Go back to add SVGs." : "Nothing in this filter."}</p>
                ) : (
                  <div className="op-grid" style={gridStyle}>
                    {d.rows.map((file, index) => (
                      <FileTile key={file.key} file={file} name={d.displayName(file)} paths={d.artwork[file.key]} selected={file.key === d.selectedKey} index={index}
                        onSelect={() => { d.setSelectedKey(file.key); s.setSheetOpen(true); }} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </ScrollArea>

      {/* Footer: a status line on the left, the step's one main action on the right */}
      <div className="flex h-14 shrink-0 items-center justify-end gap-3 border-t border-line px-5">
        <span className="mr-auto hidden min-w-0 truncate pl-1 text-[11px] text-fg-muted lg:block">
          {d.result ? "Imported icons are marked Auto until you review them." : "Nothing is saved until you press Import."}
        </span>
        {d.result ? (
          <>
            <Pressable tone="outline" onClick={() => onOpenPack(d.result!, "review")}><Icon.review size={14} />Review its motion</Pressable>
            <Pressable tone="primary" onClick={() => onOpenPack(d.result!, "library")}>Open the pack<Icon.forward size={14} /></Pressable>
          </>
        ) : d.step === 0 ? (
          <Pressable tone="primary" type="submit" form="op-import-details" disabled={!d.nameReady || !d.enabled}>Continue<Icon.forward size={14} /></Pressable>
        ) : d.step === 1 || d.dirty ? (
          <Pressable tone="primary" onClick={d.analyze} disabled={!d.files.length || busy || !d.enabled}>
            <Swap id={busy ? "busy" : "idle"}>{busy ? <motion.span className="inline-flex" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.9, ease: "linear" }}><Icon.replay size={14} /></motion.span> : <Icon.review size={14} />}</Swap>
            {d.busy === "reading" ? "Reading files…" : d.busy === "preview" ? "Checking icons…" : d.step === 1 ? "Review icons" : "Update preview"}
          </Pressable>
        ) : (
          <Pressable tone="primary" onClick={d.importPack} disabled={!d.files.length || d.issues > 0 || busy || !d.enabled}>
            <Swap id={busy ? "busy" : "idle"}>{busy ? <motion.span className="inline-flex" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.9, ease: "linear" }}><Icon.replay size={14} /></motion.span> : <Icon.importIcons size={14} />}</Swap>
            {d.busy === "import" ? "Importing…" : d.ready ? `Add ${d.ready} ${d.ready === 1 ? "icon" : "icons"} to pack` : "Finish · all icons already imported"}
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
  const file = !d.result && d.step === 2 ? d.selected : null;
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className={cn("flex h-[52px] shrink-0 items-center justify-between border-b border-line pl-4", file || onClose ? "pr-2" : "pr-4")}>
        <span className="flex min-w-0 items-center gap-2 text-xs font-semibold">
          {file ? <Icon.tune size={14} className="shrink-0 text-fg-muted" /> : <Icon.info size={14} className="shrink-0 text-fg-muted" />}
          <span className="truncate">{file ? "File details" : "This import"}</span>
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
                <div className="rounded-xl border border-line px-3.5 py-2.5">
                  <Row label="Pack">{d.destinationName || <span className="font-normal text-fg-subtle">Not named yet</span>}</Row>
                  <Row label="Goes into">{d.libraryId ? "Existing pack" : "A new pack"}</Row>
                  <Row label="Icon style">{d.style}</Row>
                  <Row label="Use cases">{d.groups.length || "None yet"}</Row>
                  <Row label="Files">{d.files.length ? <Ticker value={d.files.length} /> : <span className="font-normal text-fg-subtle">None yet</span>}</Row>
                  {d.step === 2 && !d.result && <>
                    <Row label="Ready">{d.dirty ? "Preview out of date" : <Ticker value={d.ready} />}</Row>
                    <Row label="Already imported">{d.skipped || "None"}</Row>
                    <Row label="Issues">{d.issues ? <span className="text-warning">{d.issues}</span> : "None"}</Row>
                    <Row label="Unsorted">{d.uncategorized || "None"}</Row>
                  </>}
                  {d.result && <Row label="Imported">{d.result.iconCount} icons</Row>}
                </div>
                <div>
                  <Label>What importing does</Label>
                  <ol className="space-y-3.5">
                    {HOW_IT_WORKS.map(({ icon: ItemIcon, title, text }) => (
                      <li key={title} className="flex gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-accent-subtle text-fg-accent"><ItemIcon size={15} /></span>
                        <span className="min-w-0"><span className="block text-xs font-medium">{title}</span><span className="mt-0.5 block text-xs leading-relaxed text-fg-muted">{text}</span></span>
                      </li>
                    ))}
                  </ol>
                </div>
                <p className="text-[11px] leading-relaxed text-fg-subtle">Files stay in this project. Importing adds to the library and leaves existing icons and saved motion as they are.</p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </ScrollArea>
    </div>
  );
}
