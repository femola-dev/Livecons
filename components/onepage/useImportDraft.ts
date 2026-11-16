"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { RenderPath } from "@/components/icon/LiveIcon";
import { classifyIcon, nameFromFile } from "@/lib/import/classify";
import { IMPORT_LIMITS, type ImportFile, type ImportPreview, type ImportPreviewFile, type ImportRequest, type ImportResult } from "@/lib/import/types";
import { slugify } from "@/lib/utils/slugify";
import { droppedFiles, pickedFiles, type PickedSvg } from "@/lib/import/files";
import type { IconVariant, Library } from "@/lib/types";

export type ImportStep = 0 | 1 | 2;
export type ReviewFilter = "all" | "issues" | "uncategorized" | "skipped";
export const IMPORT_STEPS = [
  { title: "Pack details", hint: "Name the pack and say what style its icons are." },
  { title: "Add folders", hint: "Each folder becomes a use case. Add several together or one at a time." },
  { title: "Review & import", hint: "Check each icon’s name, use case and suggested motion." },
] as const;

// The server returns validated, path-only SVG. It is parsed into paths here, never injected as HTML.
function pathsFromSvg(svg: string): RenderPath[] {
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  return [...doc.querySelectorAll("path")].map((p) => ({
    id: p.id,
    d: p.getAttribute("d") ?? "",
    fill: p.getAttribute("fill") ?? "none",
    stroke: p.getAttribute("stroke") ?? "none",
    strokeWidth: p.hasAttribute("stroke-width") ? Number(p.getAttribute("stroke-width")) : undefined,
    strokeLinecap: p.getAttribute("stroke-linecap") as RenderPath["strokeLinecap"],
    strokeLinejoin: p.getAttribute("stroke-linejoin") as RenderPath["strokeLinejoin"],
    fillRule: p.getAttribute("fill-rule") as RenderPath["fillRule"],
  }));
}

/**
 * The pack being imported: its details, files, server preview and result. It lives in the shell,
 * so the Import rail, centre and inspector are three views of one draft and the draft survives
 * a trip to Library or Review and back.
 */
export function useImportDraft({ onImported }: { onImported: (result: ImportResult) => void }) {
  const [step, setStep] = useState<ImportStep>(0);
  const [packName, setPackNameState] = useState("");
  const [style, setStyleState] = useState<IconVariant>("Lined");
  const [files, setFiles] = useState<ImportFile[]>([]);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [libraries, setLibraries] = useState<Library[]>([]);
  const [enabled, setEnabled] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [busy, setBusy] = useState<"reading" | "preview" | "import" | null>(null);
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoaded(false);
    fetch("/api/ingest")
      .then(async (res) => { if (!res.ok) throw new Error(); return res.json(); })
      .then((data) => { if (alive) { setLibraries(data.libraries); setEnabled(data.enabled); setLoaded(true); setError(""); } })
      .catch(() => { if (alive) { setLoaded(true); setError("Couldn’t load your packs. Retry to enable importing."); } });
    return () => { alive = false; };
  }, [loadAttempt]);

  useEffect(() => {
    const refresh = () => { setLoadAttempt((n) => n + 1); setDirty(true); };
    window.addEventListener("livecons:packs-changed", refresh);
    return () => window.removeEventListener("livecons:packs-changed", refresh);
  }, []);

  // Leaving the page would lose files that have not been imported yet.
  useEffect(() => {
    if (!files.length || result) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [files.length, result]);

  const matchingPack = libraries.find((pack) => pack.source === "upload" && slugify(pack.name) === slugify(packName));
  const libraryId = matchingPack?.id ?? "";
  const request = useCallback((): ImportRequest => ({ packName, libraryId: libraryId || undefined, style, files }), [packName, libraryId, style, files]);

  const setPackName = (value: string) => { setPackNameState(value); setDirty(true); };
  const setStyle = (value: IconVariant) => { setStyleState(value); setDirty(true); };
  /** "" starts a new pack; an uploaded pack's id adds to it and takes its name. */
  const setDestination = (id: string) => {
    setPackNameState(libraries.find((l) => l.id === id)?.name ?? "");
    setDirty(true);
  };
  const goTo = (next: ImportStep) => { setStep(next); setError(""); };
  const editFile = (key: string, patch: Partial<ImportFile>) => { setFiles((all) => all.map((f) => (f.key === key ? { ...f, ...patch } : f))); setDirty(true); setError(""); };
  const removeFile = (key: string) => { setFiles((all) => all.filter((f) => f.key !== key)); setDirty(true); setSelectedKey((k) => (k === key ? null : k)); };
  const clearFiles = () => { setFiles([]); setDirty(true); setSelectedKey(null); };

  async function addFiles(selection: File[] | PickedSvg[]) {
    if (!selection.length || busy) return;
    const incoming = "file" in selection[0] ? selection as PickedSvg[] : pickedFiles(selection as File[]);
    setError("");
    if (incoming.some(({ file }) => !/\.svg$/i.test(file.name))) { setError("Choose SVG files or a folder containing only SVG files. ZIP files aren’t supported."); return; }
    if (files.length + incoming.length > IMPORT_LIMITS.files) { setError("Import up to 500 SVG files at a time."); return; }
    if (incoming.some(({ file }) => file.size > IMPORT_LIMITS.fileBytes)) { setError("Each SVG must be 256 KB or smaller."); return; }
    if (files.reduce((n, f) => n + new Blob([f.svg]).size, 0) + incoming.reduce((n, { file }) => n + file.size, 0) > IMPORT_LIMITS.totalBytes) { setError("Import up to 10 MB of SVG files at a time."); return; }
    setBusy("reading");
    try {
      const additions = await Promise.all(incoming.map(async ({ file, filename }) => {
        return { key: crypto.randomUUID(), filename, svg: await file.text() };
      }));
      setFiles((all) => [...all, ...additions]);
      setDirty(true);
    } catch {
      setError("Couldn’t read those files. Please choose them again.");
    } finally {
      setBusy(null);
    }
  }

  async function addDrop(transfer: DataTransfer) {
    if (busy) return;
    setBusy("reading"); setError("");
    try {
      const selection = await droppedFiles(transfer);
      if (!selection.length) setError("Those folders contain no SVG files.");
      else await addFiles(selection);
    } catch (err) { setError(err instanceof Error ? err.message : "Couldn’t read those folders. Try choosing them instead."); }
    finally { setBusy(null); }
  }

  async function post(action: "preview" | "import") {
    const res = await fetch("/api/ingest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...request(), action }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || (action === "preview" ? "Couldn’t prepare this pack." : "Couldn’t import this pack."));
    return data;
  }

  /** Validates files and previews inherited use cases and provisional motion. Saves nothing. */
  async function analyze() {
    setBusy("preview"); setError("");
    try {
      const data = await post("preview");
      setPreview(data.preview); setDirty(false); setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t prepare this pack. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function importPack() {
    setBusy("import"); setError("");
    try {
      const data = await post("import");
      setResult(data.result);
      setSelectedKey(null);
      setLibraries((all) => [...all.filter((l) => l.id !== data.result.library.id), data.result.library]);
      onImported(data.result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t import this pack. Try again.");
    } finally {
      setBusy(null);
    }
  }

  const reset = () => {
    setResult(null); setFiles([]); setPreview(null); setPackNameState("");
    setDirty(false); setFilter("all"); setSelectedKey(null); setStep(0); setError("");
  };

  // Preview rows for files that are still in the draft.
  const reviewed: ImportPreviewFile[] = useMemo(() => preview?.files.filter((f) => files.some((source) => source.key === f.key)) ?? [], [preview, files]);
  const artwork = useMemo(() => {
    const map: Record<string, RenderPath[]> = {};
    if (typeof window === "undefined") return map;
    for (const file of reviewed) if (file.normalizedSvg) map[file.key] = pathsFromSvg(file.normalizedSvg);
    return map;
  }, [reviewed]);
  const issues = reviewed.filter((f) => f.error).length;
  const uncategorized = reviewed.filter((f) => !f.error && f.category === "Uncategorized").length;
  const skipped = reviewed.filter((f) => f.skipped).length;
  const rows = reviewed.filter((f) => filter === "all" || (filter === "issues" ? f.error : filter === "skipped" ? f.skipped : !f.error && f.category === "Uncategorized"));
  const groups = [...new Set(files.map((f) => classifyIcon(f.filename).category))].map((folder) => {
    const members = files.filter((f) => classifyIcon(f.filename).category === folder);
    const inherited = (matchingPack?.categoryAliases && Object.hasOwn(matchingPack.categoryAliases, slugify(folder)) ? matchingPack.categoryAliases[slugify(folder)] : undefined) ?? matchingPack?.categories.find((c) => slugify(c) === slugify(folder)) ?? folder;
    const mixed = new Set(members.map((f) => f.category ?? inherited)).size > 1;
    return { folder, name: members[0]?.category ?? inherited, mixed, count: members.length, keys: members.map((f) => f.key), sample: nameFromFile(members[0].filename) };
  });
  const renameGroup = (keys: string[], category: string) => { setFiles((all) => all.map((f) => keys.includes(f.key) ? { ...f, category } : f)); setDirty(true); setError(""); };
  const removeGroup = (keys: string[]) => { setFiles((all) => all.filter((f) => !keys.includes(f.key))); setSelectedKey((key) => key && keys.includes(key) ? null : key); setDirty(true); };
  const selected = reviewed.find((f) => f.key === selectedKey) ?? null;
  const selectedSource = selected ? files.find((f) => f.key === selected.key) ?? null : null;
  const displayName = (file: ImportPreviewFile) => files.find((f) => f.key === file.key)?.name ?? file.name ?? nameFromFile(file.filename);

  const nameReady = packName.trim().length > 0 && !!slugify(packName) && !/[\x00-\x1f/\\]/.test(packName);
  const canReach = (target: ImportStep) => !result && !busy && (target === 0 || (target === 1 && nameReady) || (target === 2 && nameReady && preview !== null && files.length > 0));

  return {
    step, goTo, canReach,
    packName, destinationName: matchingPack?.name ?? packName.trim(), setPackName, libraryId, setDestination, style, setStyle, nameReady, matchingPack,
    files, addFiles, addDrop, groups, renameGroup, removeGroup, editFile, removeFile, clearFiles,
    preview, reviewed, rows, artwork, issues, uncategorized, skipped, ready: reviewed.length - issues - skipped, displayName,
    filter, setFilter, selectedKey, setSelectedKey, selected, selectedSource,
    analyze, importPack, reset, result,
    libraries, uploadedPacks: libraries.filter((l) => l.source === "upload"),
    enabled, loaded, retryLoad: () => setLoadAttempt((n) => n + 1),
    busy, error, setError, dirty,
  };
}

export type ImportDraft = ReturnType<typeof useImportDraft>;
