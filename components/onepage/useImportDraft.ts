"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RenderPath } from "@/components/icon/LiveIcon";
import { classifyIcon, nameFromFile } from "@/lib/import/classify";
import { IMPORT_LIMITS, type ImportFile, type ImportPreview, type ImportPreviewFile, type ImportRequest, type ImportResult } from "@/lib/import/types";
import { slugify } from "@/lib/utils/slugify";
import { droppedFiles, pickedFiles, type PickedSvg } from "@/lib/import/files";
import { DEFAULT_MOTION_SKILL, isMotionSkill, type MotionSkillId } from "@/lib/motion/skills";
import type { IconVariant, Library } from "@/lib/types";

export type ImportStep = 0 | 1;
export type ReviewFilter = "all" | "issues" | "uncategorized" | "skipped";
/** Drop first, then one page to check and set up. Each icon is checked as soon as it lands. */
export const IMPORT_STEPS = [
  { title: "Add icons", hint: "Drop a pack folder. Its subfolders become use cases." },
  { title: "Check & import", hint: "Every icon is checked and given motion as it lands. Fix anything flagged, then import." },
] as const;

const STYLE_FOLDER = /^(lined|outline|outlined|stroke|filled|fill|solid)$/i;

/** A pack name from the folder that wraps the use-case folders, as in “Basil Icons/Communication/Message.svg”. */
function suggestPackName(filenames: string[]): string {
  const tops = new Set(filenames.map((f) => f.replace(/\\/g, "/").split("/")).filter((parts) => parts.length >= 3).map((parts) => parts[0]));
  const [top] = tops;
  return tops.size === 1 && top && !STYLE_FOLDER.test(top) ? top.replace(/[_-]+/g, " ").trim() : "";
}

/** Lined or Filled when every file sits under a style folder that says so. */
function detectStyle(filenames: string[]): IconVariant | null {
  const kinds = new Set(filenames.map((f) => {
    const folder = f.replace(/\\/g, "/").split("/").slice(0, -1).find((part) => STYLE_FOLDER.test(part));
    return folder ? (/^(filled|fill|solid)$/i.test(folder) ? "Filled" : "Lined") : null;
  }));
  return kinds.size === 1 ? ([...kinds][0] as IconVariant | null) : null;
}

// Server SVG is validated and parsed into paths here, never injected as HTML.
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

/** Import draft shared by the Import rail, centre and inspector, kept across view switches. */
export function useImportDraft({ onImported }: { onImported: (result: ImportResult) => void }) {
  const [step, setStep] = useState<ImportStep>(0);
  const [packName, setPackNameState] = useState("");
  const [style, setStyleState] = useState<IconVariant>("Lined");
  const [skillChoice, setSkillChoice] = useState<MotionSkillId | null>(null);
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
  const [styleChosen, setStyleChosen] = useState(false);
  // Bumped on every change, so a check that finishes after a newer edit doesn't mark the draft up to date.
  const version = useRef(0);
  const touch = () => { version.current++; setDirty(true); };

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
  // Until someone picks a skill, an existing pack keeps the one it was imported with.
  const motionSkill: MotionSkillId = skillChoice ?? (isMotionSkill(matchingPack?.motionSkill) ? matchingPack.motionSkill : DEFAULT_MOTION_SKILL);
  const request = useCallback((): ImportRequest => ({ packName, libraryId: libraryId || undefined, style, motionSkill, files }), [packName, libraryId, style, motionSkill, files]);

  const setPackName = (value: string) => { setPackNameState(value); touch(); };
  const setStyle = (value: IconVariant) => { setStyleState(value); setStyleChosen(true); touch(); };
  const setMotionSkill = (value: MotionSkillId) => { setSkillChoice(value); touch(); };
  /** "" starts a new pack; an uploaded pack's id adds to it and takes its name. */
  const setDestination = (id: string) => {
    setPackNameState(libraries.find((l) => l.id === id)?.name ?? "");
    touch();
  };
  const goTo = (next: ImportStep) => { setStep(next); setError(""); };
  const editFile = (key: string, patch: Partial<ImportFile>) => { setFiles((all) => all.map((f) => (f.key === key ? { ...f, ...patch } : f))); touch(); setError(""); };
  const removeFile = (key: string) => { setFiles((all) => all.filter((f) => f.key !== key)); touch(); setSelectedKey((k) => (k === key ? null : k)); };
  const clearFiles = () => { setFiles([]); setPreview(null); touch(); setSelectedKey(null); setStep(0); };

  async function addFiles(selection: File[] | PickedSvg[]) {
    if (!selection.length || busy === "import") return;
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
      // Fill in what the folders already say, without overriding anything chosen.
      const names = additions.map((a) => a.filename);
      if (!packName.trim()) setPackNameState(suggestPackName(names) || "My icons");
      const detected = detectStyle(names);
      if (detected && !styleChosen && !files.length) setStyleState(detected);
      touch();
      setStep(1);
    } catch {
      setError("Couldn’t read those files. Please choose them again.");
    } finally {
      setBusy(null);
    }
  }

  async function addDrop(transfer: DataTransfer) {
    if (busy === "import") return;
    setBusy("reading"); setError("");
    try {
      const selection = await droppedFiles(transfer);
      if (!selection.length) setError("Those folders contain no SVG files.");
      else await addFiles(selection);
    } catch (err) { setError(err instanceof Error ? err.message : "Couldn’t read those folders. Try choosing them instead."); }
    finally { setBusy(null); }
  }

  async function post(action: "preview" | "import", body: ImportRequest = request()) {
    const res = await fetch("/api/ingest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, action }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || (action === "preview" ? "Couldn’t prepare this pack." : "Couldn’t import this pack."));
    return data;
  }

  /** Validates files and previews use cases and provisional motion without saving. */
  async function analyze() {
    const at = version.current;
    setBusy("preview"); setError("");
    try {
      const data = await post("preview");
      setPreview(data.preview);
      if (version.current === at) setDirty(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t prepare this pack. Try again.");
    } finally {
      setBusy(null);
    }
  }

  /** Imports the icons that are ready. Files with issues stay behind in the draft rather than blocking the rest. */
  async function importPack() {
    setBusy("import"); setError("");
    try {
      const broken = new Set(reviewed.filter((f) => f.error).map((f) => f.key));
      const data = await post("import", { ...request(), files: files.filter((f) => !broken.has(f.key)) });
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
    setResult(null); setFiles([]); setPreview(null); setPackNameState(""); setSkillChoice(null); setStyleChosen(false);
    version.current++; setDirty(false); setFilter("all"); setSelectedKey(null); setStep(0); setError("");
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
  const renameGroup = (keys: string[], category: string) => { setFiles((all) => all.map((f) => keys.includes(f.key) ? { ...f, category } : f)); touch(); setError(""); };
  const removeGroup = (keys: string[]) => {
    const left = files.filter((f) => !keys.includes(f.key));
    setFiles(left); setSelectedKey((key) => key && keys.includes(key) ? null : key); touch();
    if (!left.length) { setPreview(null); setStep(0); }
  };
  const selected = reviewed.find((f) => f.key === selectedKey) ?? null;
  const selectedSource = selected ? files.find((f) => f.key === selected.key) ?? null : null;
  const displayName = (file: ImportPreviewFile) => files.find((f) => f.key === file.key)?.name ?? file.name ?? nameFromFile(file.filename);

  const nameReady = packName.trim().length > 0 && !!slugify(packName) && !/[\x00-\x1f/\\]/.test(packName);
  const canReach = (target: ImportStep) => !result && busy !== "import" && (target === 0 || files.length > 0);

  // Check icons automatically: shortly after any change, re-run the preview so the review is never out of date.
  const analyzeRef = useRef(analyze);
  analyzeRef.current = analyze;
  useEffect(() => {
    if (step !== 1 || result || !dirty || !files.length || !nameReady || !enabled || busy) return;
    const t = window.setTimeout(() => void analyzeRef.current(), preview ? 450 : 0);
    return () => window.clearTimeout(t);
  }, [step, result, dirty, files, nameReady, enabled, busy, preview, packName, style, motionSkill]);

  return {
    step, goTo, canReach,
    packName, destinationName: matchingPack?.name ?? packName.trim(), setPackName, libraryId, setDestination, style, setStyle, motionSkill, setMotionSkill, nameReady, matchingPack,
    files, addFiles, addDrop, groups, renameGroup, removeGroup, editFile, removeFile, clearFiles,
    preview, reviewed, rows, artwork, issues, uncategorized, skipped, ready: reviewed.length - issues - skipped, displayName,
    checking: busy === "preview" || (dirty && files.length > 0 && nameReady && enabled && !result),
    filter, setFilter, selectedKey, setSelectedKey, selected, selectedSource,
    analyze, importPack, reset, result,
    libraries, uploadedPacks: libraries.filter((l) => l.source === "upload"),
    enabled, loaded, retryLoad: () => setLoadAttempt((n) => n + 1),
    busy, error, setError, dirty,
  };
}

export type ImportDraft = ReturnType<typeof useImportDraft>;
