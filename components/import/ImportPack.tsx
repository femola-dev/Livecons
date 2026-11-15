"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/onepage/icons";
import { Pressable } from "@/components/onepage/micro";
import { buttonClass } from "@/components/ui/Button";
import { LiveIcon, type LiveIconHandle } from "@/components/LiveIcon";
import { cn } from "@/lib/cn";
import type { IconVariant, Library } from "@/lib/types";
import { IMPORT_CATEGORIES, IMPORT_LIMITS, type ImportFile, type ImportPreview, type ImportPreviewFile, type ImportRequest, type ImportResult } from "@/lib/import/types";
import { nameFromFile } from "@/lib/import/classify";
import type { RenderPath } from "@/components/LiveIcon";

const { back: ArrowLeft, forward: ArrowRight, check: Check, approve: CheckCircle2, warning: CircleAlert, code: FileCode2, library: FolderOpen, copy: Layers2, replay: Loader2, importIcons: Plus, logo: Sparkles, importIcons: Upload, close: X } = Icon;
function Shapes({ size = 23, className, fill }: { size?: number; className?: string; fill?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4" fill={fill === "none" ? "none" : "currentColor"} stroke="currentColor" strokeWidth="1.5" /></svg>;
}
function Button({ variant = "secondary", ...props }: React.ComponentProps<typeof Pressable> & { variant?: "primary" | "secondary" | "ghost" }) {
  return <Pressable tone={variant === "primary" ? "primary" : variant === "secondary" ? "outline" : "ghost"} {...props} />;
}
function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn("op-select", className)} {...props} />;
}

const field = "h-11 w-full rounded-lg border border-line-control bg-app px-3 text-sm text-fg outline-none placeholder:text-fg-subtle focus:border-line-selected focus:ring-2 focus:ring-accent/10";
const steps = ["Pack details", "Add SVGs", "Review & import"];

// Preview artwork is parsed from the server's validated, path-only SVG, never injected as HTML.
function MotionPreview({ file }: { file: ImportPreviewFile }) {
  const [paths, setPaths] = useState<RenderPath[]>([]);
  const motion = useRef<LiveIconHandle>(null);
  useEffect(() => {
    if (!file.normalizedSvg) { setPaths([]); return; }
    const doc = new DOMParser().parseFromString(file.normalizedSvg, "image/svg+xml");
    setPaths([...doc.querySelectorAll("path")].map((p) => ({ id: p.id, d: p.getAttribute("d") ?? "", fill: p.getAttribute("fill") ?? "none", stroke: p.getAttribute("stroke") ?? "none", strokeWidth: p.hasAttribute("stroke-width") ? Number(p.getAttribute("stroke-width")) : undefined, strokeLinecap: p.getAttribute("stroke-linecap") as RenderPath["strokeLinecap"], strokeLinejoin: p.getAttribute("stroke-linejoin") as RenderPath["strokeLinejoin"], fillRule: p.getAttribute("fill-rule") as RenderPath["fillRule"] })));
  }, [file.normalizedSvg]);
  return <button type="button" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-line bg-tile text-fg focus-visible:outline-none focus-visible:ring-2 disabled:pointer-events-none" aria-label={`Preview ${file.name} motion`} disabled={!paths.length} onMouseEnter={() => motion.current?.startAnimation()} onMouseLeave={() => motion.current?.stopAnimation()} onFocus={() => motion.current?.startAnimation()} onBlur={() => motion.current?.stopAnimation()} onClick={() => motion.current?.replay()}>
    {paths.length ? <LiveIcon ref={motion} paths={paths} spec={file.motion ?? null} size={30} /> : <FileCode2 size={22} className="text-fg-subtle" />}
  </button>;
}

export function ImportPack({ embedded = false, onImported, onExplore, onReview }: { embedded?: boolean; onImported?: (result: ImportResult) => void; onExplore?: (result: ImportResult) => void; onReview?: (result: ImportResult) => void }) {
  const [step, setStep] = useState(0);
  const [packName, setPackName] = useState("");
  const [libraryId, setLibraryId] = useState("");
  const [style, setStyle] = useState<IconVariant>("Lined");
  const [useCase, setUseCase] = useState<ImportRequest["useCase"]>("auto");
  const [files, setFiles] = useState<ImportFile[]>([]);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [libraries, setLibraries] = useState<Library[]>([]);
  const [enabled, setEnabled] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState<"reading" | "preview" | "import" | null>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<"all" | "issues" | "uncategorized">("all");
  const [dirty, setDirty] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoaded(false);
    fetch("/api/ingest").then(async (res) => { if (!res.ok) throw new Error(); return res.json(); }).then((data) => {
      if (alive) { setLibraries(data.libraries); setEnabled(data.enabled); setLoaded(true); setError(""); }
    }).catch(() => { if (alive) { setLoaded(true); setError("Couldn’t load your packs. Try again to enable importing."); } });
    return () => { alive = false; };
  }, [loadAttempt]);
  useEffect(() => { if (step > 0 || result) heading.current?.focus(); }, [step, result]);
  useEffect(() => {
    if (!files.length || result) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [files.length, result]);

  const request = (): ImportRequest => ({ packName, libraryId: libraryId || undefined, style, useCase, files });
  const go = (next: number) => { setStep(next); setError(""); };
  const editFile = (key: string, patch: Partial<ImportFile>) => { setFiles((all) => all.map((f) => f.key === key ? { ...f, ...patch } : f)); setDirty(true); setError(""); };
  const remove = (key: string) => { setFiles((all) => all.filter((f) => f.key !== key)); setDirty(true); };

  async function addFiles(incoming: File[]) {
    if (!incoming.length || busy) return;
    setError("");
    if (incoming.some((f) => !/\.svg$/i.test(f.name))) { setError("Choose SVG files or a folder containing only SVG files. ZIP files aren’t supported."); return; }
    if (files.length + incoming.length > IMPORT_LIMITS.files) { setError("Import up to 500 SVG files at a time."); return; }
    if (incoming.some((f) => f.size > IMPORT_LIMITS.fileBytes)) { setError("Each SVG must be 256 KB or smaller."); return; }
    if (files.reduce((n, f) => n + new Blob([f.svg]).size, 0) + incoming.reduce((n, f) => n + f.size, 0) > IMPORT_LIMITS.totalBytes) { setError("Import up to 10 MB of SVG files at a time."); return; }
    setBusy("reading");
    try {
      const additions = await Promise.all(incoming.map(async (file) => {
        const filename = file.webkitRelativePath || file.name;
        const folders = filename.split("/").slice(0, -1).reverse();
        const folderStyle = folders.find((p) => /^(lined|outline|filled|solid)$/i.test(p));
        const variant: IconVariant = folderStyle ? /^(filled|solid)$/i.test(folderStyle) ? "Filled" : "Lined" : style;
        return { key: crypto.randomUUID(), filename, svg: await file.text(), variant };
      }));
      setFiles((all) => [...all, ...additions]); setDirty(true);
    } catch { setError("Couldn’t read those files. Please choose them again."); }
    finally { setBusy(null); }
  }

  async function analyze() {
    setBusy("preview"); setError("");
    try {
      const res = await fetch("/api/ingest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...request(), action: "preview" }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn’t prepare this pack.");
      setPreview(data.preview); setDirty(false); setStep(2);
    } catch (err) { setError(err instanceof Error ? err.message : "Couldn’t prepare this pack. Try again."); }
    finally { setBusy(null); }
  }

  async function importPack() {
    setBusy("import"); setError("");
    try {
      const res = await fetch("/api/ingest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...request(), action: "import" }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn’t import this pack.");
      setResult(data.result);
      onImported?.(data.result);
      setLibraries((all) => [...all.filter((l) => l.id !== data.result.library.id), data.result.library]);
    } catch (err) { setError(err instanceof Error ? err.message : "Couldn’t import this pack. Try again."); }
    finally { setBusy(null); }
  }

  const visibleFiles = preview?.files.filter((f) => files.some((source) => source.key === f.key)) ?? [];
  const issues = visibleFiles.filter((f) => f.error).length;
  const uncategorized = visibleFiles.filter((f) => !f.error && f.category === "Uncategorized").length;
  const rows = visibleFiles.filter((f) => reviewFilter === "all" || (reviewFilter === "issues" ? f.error : !f.error && f.category === "Uncategorized"));
  const uploadedPacks = libraries.filter((l) => l.source === "upload");
  const reset = () => { setResult(null); setFiles([]); setPreview(null); setPackName(""); setLibraryId(""); setUseCase("auto"); setDirty(false); setReviewFilter("all"); setStep(0); setError(""); };

  return <div className="mx-auto max-w-[1160px] px-4 pb-20 pt-8 sm:px-6 lg:pt-12">
    {!embedded && <Link href="/" className="mb-6 inline-flex min-h-10 items-center gap-2 text-sm text-fg-muted hover:text-fg"><ArrowLeft size={15} />Back to gallery</Link>}
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><p className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-fg-accent"><Layers2 size={14} />Your library, expanded</p><h1 ref={heading} tabIndex={-1} className="text-balance text-3xl font-semibold tracking-tight text-fg outline-none sm:text-4xl">{result ? "Your icons are in." : "Import an icon pack"}</h1><p className="mt-3 max-w-xl text-pretty text-sm leading-6 text-fg-muted">{result ? `${result.library.name} is ready to explore in your gallery.` : "Bring your SVGs into Livecons. Give your pack a name, organize icons by use case, and give each one motion."}</p></div>
      <span className="mt-1 rounded-full border border-line bg-tile px-3 py-1.5 text-xs text-fg-muted">SVG files & folders</span>
    </div>

    {!result && <ol aria-label="Import progress" className="my-8 grid grid-cols-3 gap-2 sm:gap-4">{steps.map((label, index) => <li key={label} aria-current={step === index ? "step" : undefined} className={cn("flex items-center gap-2 border-t-2 pt-4 text-xs sm:gap-3 sm:text-sm", step >= index ? "border-accent text-fg" : "border-line text-fg-subtle")}><span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs", step >= index ? "bg-accent text-fg-on-accent" : "bg-track text-fg-muted")}>{step > index ? <Check size={13} /> : index + 1}</span>{label}</li>)}</ol>}

    {error && <div role="alert" className="my-5 flex items-start gap-3 rounded-xl border border-line-control bg-tile p-4 text-sm"><CircleAlert size={18} className="mt-0.5 shrink-0 text-warning" /><div className="flex-1">{error}</div>{!enabled && <Button onClick={() => setLoadAttempt((n) => n + 1)}>Retry</Button>}</div>}
    {loaded && !enabled && !error && <p role="status" className="my-5 rounded-xl border border-line bg-tile p-4 text-sm text-fg-muted">Open Livecons in your local development workspace to import and save packs.</p>}

    {result ? <section className="mt-8 rounded-2xl border border-line p-6 sm:p-10" aria-label="Import complete">
      <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-accent-subtle text-fg-accent"><CheckCircle2 size={25} /></div>
      <h2 className="text-xl font-semibold">Meet {result.library.name}</h2>
      <p className="mt-3 text-sm leading-6 text-fg-muted"><strong className="font-medium text-fg">{result.iconCount} icons · {result.variantCount} SVG styles</strong> imported across {result.categories.length} use {result.categories.length === 1 ? "case" : "cases"}. Each style has its own editable starter animation.</p>
      <div className="mt-4 flex flex-wrap gap-2">{result.categories.map((c) => <span key={c} className="rounded-md bg-tile px-2.5 py-1.5 text-xs text-fg-muted">{c}</span>)}</div>
      <div className="my-6 flex items-start gap-3 rounded-xl bg-tile p-4 text-sm"><Sparkles size={18} className="mt-0.5 shrink-0 text-fg-accent" /><p className="text-fg-muted">Motion uses the shared Livecons recipes. Review each suggestion for path grouping, timing, and the final pose before approving it.</p></div>
      <div className="flex flex-wrap gap-3">{onExplore ? <Button variant="primary" onClick={() => onExplore(result)}>Explore this pack<ArrowRight size={15} /></Button> : <Link className={buttonClass({ variant: "primary" })} href={`/?library=${encodeURIComponent(result.library.id)}&style=${encodeURIComponent(visibleFiles.find((f) => !f.error)?.variant ?? result.style)}`}>Explore this pack<ArrowRight size={15} /></Link>}{onReview ? <Button onClick={() => onReview(result)}>Review animations</Button> : <Link className={buttonClass()} href={`/review?library=${encodeURIComponent(result.library.id)}&style=${encodeURIComponent(visibleFiles.find((f) => !f.error)?.variant ?? result.style)}`}>Review animations</Link>}<Button variant="ghost" onClick={reset}><Plus size={15} />Import another pack</Button></div>
    </section> : <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <section className="min-w-0 rounded-2xl border border-line bg-app p-5 sm:p-7" aria-labelledby="step-heading" aria-busy={!!busy}>
        {step === 0 && <form onSubmit={(event) => { event.preventDefault(); go(1); }}>
          <h2 id="step-heading" className="text-lg font-semibold">First, tell us about your pack</h2><p className="mt-1 text-sm leading-6 text-fg-muted">These details keep your icons organized and easy to find.</p>
          {uploadedPacks.length > 0 && <label className="mt-6 block text-sm font-medium">Import destination<Select className="mt-2 w-full" value={libraryId} onChange={(e) => { const id = e.target.value; setLibraryId(id); setPackName(libraries.find((l) => l.id === id)?.name ?? ""); setDirty(true); }}><option value="">Create a new pack</option>{uploadedPacks.map((l) => <option key={l.id} value={l.id}>Add to {l.name}</option>)}</Select></label>}
          <label className="mt-6 block text-sm font-medium" htmlFor="pack-name">Icon pack name <span className="text-fg-subtle">*</span></label>
          <input id="pack-name" required maxLength={80} value={packName} readOnly={!!libraryId} onChange={(e) => { setPackName(e.target.value); setDirty(true); }} className={cn(field, "mt-2")} placeholder="e.g. Orbit Icons" autoComplete="off" />
          <p className="mt-2 text-xs text-fg-muted">Your pack will appear as its own collection in the gallery.</p>
          <fieldset className="mt-7"><legend className="text-sm font-medium">Icon style <span className="text-fg-subtle">*</span></legend><div className="mt-3 grid grid-cols-2 gap-3">{(["Lined", "Filled"] as const).map((v) => <label key={v} className={cn("relative flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors", style === v ? "border-line-selected bg-accent-subtle" : "border-line hover:border-line-hover")}><input type="radio" name="style" value={v} checked={style === v} onChange={() => { setStyle(v); setDirty(true); }} className="sr-only peer" /><span className="absolute inset-0 rounded-xl peer-focus-visible:ring-2 peer-focus-visible:ring-accent" /><Shapes size={23} fill={v === "Filled" ? "currentColor" : "none"} className={cn("mt-0.5 shrink-0", style === v ? "text-fg-accent" : "text-fg-muted")} /><span className="min-w-0"><span className="block text-sm font-medium">{v}</span><span className="mt-1 block text-xs leading-5 text-fg-muted">{v === "Lined" ? "Outline and stroke icons" : "Solid and filled icons"}</span></span></label>)}</div><p className="mt-2 text-xs leading-5 text-fg-muted">Sets the default for added files. Lined / Outline and Filled / Solid folders are detected automatically. You can adjust each file in review.</p></fieldset>
          <label className="mt-7 block text-sm font-medium" htmlFor="use-case">Default use case <span className="font-normal text-fg-subtle">· optional</span></label>
          <Select id="use-case" className="mt-2 w-full" value={useCase} onChange={(e) => { setUseCase(e.target.value as ImportRequest["useCase"]); setDirty(true); }}><option value="auto">Suggest from filenames & folders</option>{IMPORT_CATEGORIES.filter((c) => c !== "Uncategorized").map((c) => <option key={c} value={c}>{c}</option>)}</Select>
          <p className="mt-2 text-xs leading-5 text-fg-muted">Used when an icon’s name or folder doesn’t suggest a category.</p>
          <div className="mt-8 flex justify-end border-t border-line pt-5"><Button type="submit" variant="primary" disabled={!packName.trim() || !enabled}>Continue<ArrowRight size={15} /></Button></div>
        </form>}

        {step === 1 && <>
          <h2 id="step-heading" className="text-lg font-semibold">Add your SVG files</h2><p className="mt-1 text-sm leading-6 text-fg-muted">Upload individual icons or choose a folder to keep category and style hints.</p>
          <div onDragOver={(event) => { event.preventDefault(); if (!busy) setDragging(true); }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false); }} onDrop={(event) => { event.preventDefault(); setDragging(false); if (Array.from(event.dataTransfer.items).some((item) => item.webkitGetAsEntry?.()?.isDirectory)) { setError("Use Choose a folder to import folders and their contents."); return; } void addFiles(Array.from(event.dataTransfer.files)); }} className={cn("mt-6 flex flex-col items-center rounded-xl border-2 border-dashed px-4 py-10 text-center transition-colors", dragging ? "border-line-selected bg-accent-subtle" : "border-line-control bg-tile")}>
            <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-app text-fg-accent"><Upload size={23} /></span><p className="text-sm font-medium">Drop SVG files here</p><p className="mt-1 text-xs leading-5 text-fg-muted">Up to 500 files · 256 KB per file · 10 MB total</p><div className="mt-5 flex flex-wrap justify-center gap-2"><Button variant="primary" onClick={() => fileInput.current?.click()} disabled={!!busy}><Plus size={15} />Choose files</Button><Button onClick={() => folderInput.current?.click()} disabled={!!busy}><FolderOpen size={15} />Choose a folder</Button></div><p className="mt-4 text-xs text-fg-subtle">Plain SVGs with paths or basic shapes. No ZIP needed.</p>
          </div>
          <input ref={fileInput} type="file" accept=".svg,image/svg+xml" multiple className="hidden" onChange={(e) => { void addFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
          <input ref={folderInput} type="file" multiple {...{ webkitdirectory: "", directory: "" }} className="hidden" onChange={(e) => { const all = Array.from(e.target.files ?? []); const svgs = all.filter((f) => /\.svg$/i.test(f.name)); if (!svgs.length) setError("That folder contains no SVG files."); else void addFiles(svgs); e.target.value = ""; }} />
          {files.length > 0 && <div className="mt-6"><div className="mb-3 flex items-center justify-between text-sm"><span className="font-medium">{files.length} files added</span><Button variant="ghost" onClick={() => { setFiles([]); setDirty(true); }} disabled={!!busy}>Clear all</Button></div><ul className="max-h-64 divide-y divide-[color:var(--lc-border-divider)] overflow-y-auto rounded-xl border border-line">{files.map((f) => <li key={f.key} className="flex items-center gap-3 px-4 py-2"><FileCode2 size={16} className="shrink-0 text-fg-muted" /><span className="min-w-0 flex-1 truncate text-xs" title={f.filename}>{f.filename}</span><span className="text-xs text-fg-muted">{f.variant ?? style}</span><Button iconOnly variant="ghost" aria-label={`Remove ${f.filename}`} onClick={() => remove(f.key)} disabled={!!busy}><X size={14} /></Button></li>)}</ul></div>}
          <div className="mt-7 flex items-center justify-between gap-3 border-t border-line pt-5"><Button variant="ghost" onClick={() => go(0)} disabled={!!busy}><ArrowLeft size={15} />Back</Button><Button variant="primary" onClick={analyze} disabled={!files.length || !!busy || !enabled}>{busy ? <Loader2 size={15} className="animate-spin motion-reduce:animate-none" /> : <Sparkles size={15} />}{busy === "reading" ? "Reading files…" : busy === "preview" ? "Preparing icons…" : "Review icons"}</Button></div>
        </>}

        {step === 2 && <>
          <h2 id="step-heading" className="text-lg font-semibold">A place for every icon</h2><p className="mt-1 text-sm leading-6 text-fg-muted">Check the names, styles, and use cases below. Hover over a preview to try its suggested motion.</p>
          <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter import review">{([['all', `All files · ${files.length}`], ['issues', `File issues · ${issues}`], ['uncategorized', `Uncategorized · ${uncategorized}`]] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={reviewFilter === value} onClick={() => setReviewFilter(value)} className={cn("min-h-10 rounded-lg border px-3 text-xs focus-visible:outline-none focus-visible:ring-2", reviewFilter === value ? "border-line-selected bg-accent-subtle text-fg-accent" : "border-line text-fg-muted")}>{label}</button>)}</div>
          {dirty && <p role="status" className="mt-4 rounded-lg bg-tile p-3 text-xs leading-5 text-fg-muted">You have changes. Update the preview to check categories, duplicate names, and motion again.</p>}
          {issues > 0 && !dirty && <p role="status" className="mt-4 flex items-start gap-2 text-xs leading-5 text-fg-muted"><CircleAlert size={15} className="mt-0.5 shrink-0 text-warning" />Resolve or remove files with issues before importing. Nothing has been saved yet.</p>}
          <div className="mt-4 max-h-[640px] space-y-3 overflow-y-auto pr-1">{rows.map((row) => {
            const source = files.find((f) => f.key === row.key)!;
            return <div key={row.key} className="rounded-xl border border-line p-4"><div className="flex gap-3"><MotionPreview file={row} /><div className="min-w-0 flex-1"><input aria-label={`Icon name for ${row.filename}`} value={source.name ?? nameFromFile(source.filename)} maxLength={80} onChange={(e) => editFile(row.key, { name: e.target.value })} className={cn(field, "h-10")} disabled={!!busy} /><p className="mt-1 truncate text-[11px] text-fg-subtle" title={row.filename}>{row.filename}</p></div><Button iconOnly variant="ghost" aria-label={`Remove ${row.filename}`} onClick={() => remove(row.key)} disabled={!!busy}><X size={14} /></Button></div><div className="mt-3 grid grid-cols-[100px_minmax(0,1fr)] gap-3"><label className="text-xs text-fg-muted">Style<Select aria-label={`Style for ${row.filename}`} className="mt-1 w-full" value={source.variant ?? row.variant} onChange={(e) => editFile(row.key, { variant: e.target.value as IconVariant })} disabled={!!busy}><option>Lined</option><option>Filled</option></Select></label><label className="text-xs text-fg-muted">Use case<Select aria-label={`Use case for ${row.filename}`} className="mt-1 w-full" value={source.category ?? row.category} onChange={(e) => editFile(row.key, { category: e.target.value as ImportFile["category"] })} disabled={!!busy}>{IMPORT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select></label></div>{row.error ? <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-fg-muted"><CircleAlert size={14} className="mt-0.5 shrink-0 text-warning" />{row.error}</p> : <p className="mt-3 text-[11px] leading-5 text-fg-muted">{source.category ? "Use case chosen by you" : row.categoryReason}<span className="mx-1.5">·</span>{row.motion?.parts.length} motion {row.motion?.parts.length === 1 ? "part" : "parts"} · Not reviewed</p>}</div>;
          })}{rows.length === 0 && <p className="rounded-xl bg-tile p-6 text-center text-sm text-fg-muted">{files.length === 0 ? "No files left. Go back to add SVGs." : "No files in this view."}</p>}</div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5"><Button variant="ghost" onClick={() => go(1)} disabled={!!busy}><ArrowLeft size={15} />Back</Button>{dirty ? <Button variant="primary" onClick={analyze} disabled={!files.length || !!busy}>{busy && <Loader2 size={15} className="animate-spin motion-reduce:animate-none" />}Update preview</Button> : <Button variant="primary" onClick={importPack} disabled={!files.length || issues > 0 || !!busy || !enabled}>{busy ? <Loader2 size={15} className="animate-spin motion-reduce:animate-none" /> : <Upload size={15} />}{busy === "import" ? "Importing pack…" : `Import ${preview?.iconCount ?? 0} icons`}</Button>}</div>
        </>}
      </section>
      <aside className="space-y-5 lg:sticky lg:top-24">
        <div className="rounded-2xl border border-line bg-tile p-5"><h2 className="text-sm font-semibold">What happens when you import?</h2><ol className="mt-5 space-y-5">{[{ title: "Keep your pack together", text: "Find it by pack name, alongside your existing icon collections.", Icon: Layers2 }, { title: "Organize by use case", text: "Names and folders suggest categories. You have the final say.", Icon: FolderOpen }, { title: "Give every icon motion", text: "The shared Livecons motion system assigns a gesture to each icon, ready to refine in Review.", Icon: Sparkles }].map(({ title, text, Icon }) => <li key={title} className="flex gap-3"><Icon size={17} className="mt-0.5 shrink-0 text-fg-accent" /><div><h3 className="text-xs font-medium">{title}</h3><p className="mt-1 text-xs leading-5 text-fg-muted">{text}</p></div></li>)}</ol></div>
        {packName.trim() && <div className="rounded-2xl border border-line p-5"><p className="text-[11px] font-medium uppercase tracking-widest text-fg-subtle">This import</p><p className="mt-3 break-words text-base font-semibold">{packName}</p><p className="mt-1 text-xs leading-5 text-fg-muted">{style} by default{files.length > 0 ? ` · ${files.length} SVG files` : ""}</p>{step === 2 && !dirty && <p className="mt-3 flex items-center gap-2 text-xs text-fg-accent"><Check size={14} />{visibleFiles.filter((f) => !f.error).length} ready to import</p>}</div>}
        <p className="px-1 text-xs leading-5 text-fg-subtle">Files stay in this workspace. Importing adds to your library and keeps existing icons and saved motion intact.</p>
      </aside>
    </div>}
    {busy && <p role="status" className="sr-only">{busy === "import" ? "Saving your icon pack" : busy === "preview" ? "Validating SVGs and preparing per-icon motion" : "Reading SVG files"}</p>}
  </div>;
}
