"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Gallery } from "@/components/gallery/useGallery";
import { sameMotion } from "@/lib/motion/dial";
import type { MotionSpec } from "@/lib/motion/types";
import type { IconMetadata, IconVariant } from "@/lib/types";
import type { StatusKey, Toast } from "./micro";

export type View = "library" | "studio" | "review" | "import";
export const VIEW_ORDER: View[] = ["library", "studio", "review", "import"];
export type StatusFilter = "all" | MotionSpec["status"];
export type Prefs = { rail: boolean; inspector: boolean; compact: boolean; inspectorWidth: number };

export const INSPECTOR_MIN = 312;
export const INSPECTOR_MAX = 460;
const DEFAULT_PREFS: Prefs = { rail: true, inspector: false, compact: false, inspectorWidth: 348 };
const PREFS_KEY = "livecons.onepage.v1";
const SAVED_KEY = "livecons.saved.v1"; // shared with the current workspace, so bookmarks carry over

/** Saving writes db/motion, which only the local dev server allows (see app/api/motion). */
export const OWNER_MODE = process.env.NODE_ENV === "development";

const isView = (v: unknown): v is View => VIEW_ORDER.includes(v as View);

/** All one-page studio state, shared by the Library, Studio, Review and Import views. */
export function useOnePage(g: Gallery) {
  const [view, setViewState] = useState<View>("library");
  const [direction, setDirection] = useState(1);
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  // Small screens use a sheet; desktop uses the inspector dock (prefs.inspector).
  const [sheetOpen, setSheetOpen] = useState(false);
  // Bumped when the selection moves by keyboard or deep link, which is when the grid should follow it.
  const [stepNonce, setStepNonce] = useState(0);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [recipe, setRecipe] = useState("all");
  const [playbackRate, setPlaybackRate] = useState(1);
  const [appearance, setAppearanceState] = useState({ size: 24, stroke: 1.5, color: "currentColor" });
  const [edits, setEdits] = useState<Record<string, MotionSpec>>({});
  const [stored, setStored] = useState<Record<string, MotionSpec>>({});
  const [toasts, setToasts] = useState<Toast[]>([]);
  // Studio editing focus: the part being tuned, the part under the pointer, and the stroke-picking cursor.
  const [partId, setPartId] = useState<string | null>(null);
  const [partHover, setPartHover] = useState<string | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const toastId = useRef(0);
  const pendingIcon = useRef<string | null>(null);

  /* ---- toasts */
  const toast = useCallback((message: string, tone: Toast["tone"] = "ok") => {
    const id = ++toastId.current;
    setToasts((items) => [...items.slice(-2), { id, message, tone }]);
    window.setTimeout(() => setToasts((items) => items.filter((t) => t.id !== id)), 1900);
  }, []);

  /* ---- persistence: prefs + bookmarks in localStorage, view + icon in the URL */
  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem(PREFS_KEY) || "null");
      if (p && typeof p === "object") {
        setPrefs({
          rail: p.rail !== false,
          inspector: false, // Start closed on every visit, even if it was previously open.
          compact: p.compact === true,
          inspectorWidth: Math.min(INSPECTOR_MAX, Math.max(INSPECTOR_MIN, Number(p.inspectorWidth) || DEFAULT_PREFS.inspectorWidth)),
        });
      }
      const s = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
      if (Array.isArray(s)) setSaved(s.filter((id) => typeof id === "string"));
    } catch {
      /* storage unavailable: defaults apply */
    }
    const params = new URLSearchParams(window.location.search);
    const v = params.get("view");
    if (isView(v)) setViewState(v);
    pendingIcon.current = params.get("icon");
    setReady(true);
    return () => {
      // Leave no trace in the URL when another UI takes over.
      const url = new URL(window.location.href);
      url.searchParams.delete("view");
      url.searchParams.delete("icon");
      window.history.replaceState(window.history.state, "", url);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
      localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
    } catch {
      /* storage unavailable */
    }
  }, [prefs, saved, ready]);

  useEffect(() => {
    if (!ready || g.loading) return;
    const url = new URL(window.location.href);
    if (view === "library") url.searchParams.delete("view");
    else url.searchParams.set("view", view);
    if (activeId) url.searchParams.set("icon", activeId);
    else url.searchParams.delete("icon");
    window.history.replaceState(window.history.state, "", url);
  }, [view, activeId, ready, g.loading]);

  /* ---- motion specs: session edits over saved defaults over what the server sent */
  const keyOf = (id: string, variant: IconVariant) => `${id}/${variant}`;
  const baseOf = useCallback(
    (id: string, variant: IconVariant): MotionSpec | null => stored[keyOf(id, variant)] ?? g.motion[id]?.[variant] ?? null,
    [stored, g.motion]
  );
  const specOf = useCallback(
    (id: string, variant: IconVariant): MotionSpec | null => edits[keyOf(id, variant)] ?? baseOf(id, variant),
    [edits, baseOf]
  );
  const isModified = useCallback(
    (id: string, variant: IconVariant) => {
      const edit = edits[keyOf(id, variant)];
      const base = baseOf(id, variant);
      return Boolean(edit && base && !sameMotion(edit, base));
    },
    [edits, baseOf]
  );
  const statusOf = useCallback(
    (id: string, variant: IconVariant): StatusKey | null => {
      const base = baseOf(id, variant);
      if (!base) return null;
      return isModified(id, variant) ? "modified" : base.status;
    },
    [baseOf, isModified]
  );
  const editSpec = useCallback((next: MotionSpec) => {
    setEdits((all) => ({ ...all, [keyOf(next.iconId, next.variant)]: next }));
  }, []);
  const resetSpec = useCallback((id: string, variant: IconVariant) => {
    setEdits((all) => {
      const next = { ...all };
      delete next[keyOf(id, variant)];
      return next;
    });
  }, []);
  /** Saves the spec as the icon's default (owner mode only) and resolves to whether it was stored. */
  const persist = useCallback(
    async (spec: MotionSpec, message: string) => {
      if (!OWNER_MODE) {
        toast("Saving needs the local dev server", "warn");
        return false;
      }
      try {
        const res = await fetch("/api/motion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(spec) });
        if (!res.ok) throw new Error();
      } catch {
        toast("Save failed", "warn");
        return false;
      }
      const key = keyOf(spec.iconId, spec.variant);
      const next: MotionSpec = { ...spec, status: spec.status === "reviewed" ? "reviewed" : "custom" };
      setStored((all) => ({ ...all, [key]: next }));
      setEdits((all) => {
        const rest = { ...all };
        delete rest[key];
        return rest;
      });
      toast(message);
      return true;
    },
    [toast]
  );

  // Category renames migrate IDs without losing bookmarks or unsaved studio edits.
  const remapIconIds = (ids: Record<string, string>) => {
    setSaved((all) => all.map((id) => ids[id] ?? id));
    setActiveId((id) => id ? ids[id] ?? id : null);
    const remap = (all: Record<string, MotionSpec>) => Object.fromEntries(Object.values(all).map((spec) => {
      const iconId = ids[spec.iconId] ?? spec.iconId;
      return [keyOf(iconId, spec.variant), { ...spec, iconId }];
    }));
    setStored(remap); setEdits(remap);
  };

  /* ---- the working list */
  const list = useMemo(() => {
    let items = savedOnly ? g.filtered.filter((i) => saved.includes(i.id)) : g.filtered;
    if (view === "review") {
      items = items.filter((i) => {
        const spec = baseOf(i.id, g.variant);
        if (!spec) return false;
        if (status !== "all" && spec.status !== status) return false;
        if (recipe !== "all" && !spec.parts.some((p) => p.recipe === recipe)) return false;
        return true;
      });
    }
    return items;
  }, [g.filtered, g.variant, savedOnly, saved, view, status, recipe, baseOf]);

  const reviewCounts = useMemo(() => {
    const counts = { all: 0, auto: 0, reviewed: 0, custom: 0 };
    for (const i of g.libraryIcons) {
      const spec = i.variants[g.variant] ? baseOf(i.id, g.variant) : null;
      if (!spec) continue;
      counts.all++;
      counts[spec.status]++;
    }
    return counts;
  }, [g.libraryIcons, g.variant, baseOf]);

  const icon: IconMetadata | null = useMemo(() => list.find((i) => i.id === activeId) ?? null, [list, activeId]);

  // A new icon or style starts on its first part.
  useEffect(() => { setPartId(null); setPartHover(null); }, [activeId, g.variant]);
  // Inspecting only exists on the Studio stage.
  useEffect(() => { if (view !== "studio") setInspecting(false); }, [view]);

  // Restore ?icon= once the library has loaded.
  useEffect(() => {
    if (g.loading || !pendingIcon.current) return;
    const id = pendingIcon.current;
    pendingIcon.current = null;
    const target = g.icons.find((i) => i.id === id);
    if (target) {
      g.setLibrary(target.library);
      setActiveId(id);
      setStepNonce((n) => n + 1);
    }
  }, [g.loading, g.icons, g.setLibrary]);

  // Studio and Review always work on an icon; fall back to the first one in the list.
  useEffect(() => {
    if (g.loading || pendingIcon.current) return;
    if ((view === "studio" || view === "review") && !icon && list.length) setActiveId(list[0].id);
  }, [view, icon, list, g.loading]);

  const select = useCallback((id: string) => {
    setActiveId(id);
    setPrefs((p) => ({ ...p, inspector: true }));
    setSheetOpen(true);
  }, []);

  const step = useCallback(
    (dir: 1 | -1) => {
      if (!list.length) return;
      const at = list.findIndex((i) => i.id === activeId);
      const next = list[(at + dir + list.length) % list.length];
      setActiveId(next.id);
      setStepNonce((n) => n + 1);
    },
    [list, activeId]
  );

  const setView = useCallback(
    (next: View) => {
      setViewState((current) => {
        setDirection(VIEW_ORDER.indexOf(next) >= VIEW_ORDER.indexOf(current) ? 1 : -1);
        return next;
      });
    },
    []
  );

  /** Opens any icon in the Studio, clearing filters that would hide it (used by Import's flagged list). */
  const openInStudio = useCallback(
    (id: string, variant?: IconVariant) => {
      const target = g.icons.find((i) => i.id === id);
      if (!target) return;
      if (target.library !== g.library) g.setLibrary(target.library);
      if (variant && target.variants[variant]) g.setVariant(variant);
      if (!list.some((i) => i.id === id)) {
        g.reset();
        setSavedOnly(false);
      }
      setActiveId(id);
      setView("studio");
    },
    [g, list, setView]
  );

  const toggleSaved = useCallback(
    (id: string) => setSaved((items) => (items.includes(id) ? items.filter((x) => x !== id) : [...items, id])),
    []
  );
  const setAppearance = useCallback(
    (patch: Partial<{ size: number; stroke: number; color: string }>) => setAppearanceState((a) => ({ ...a, ...patch })),
    []
  );
  const clearFilters = useCallback(() => {
    g.reset();
    setSavedOnly(false);
    setStatus("all");
    setRecipe("all");
  }, [g]);
  const filtersActive = Boolean(g.query || g.trigger !== "all" || g.category !== "All" || savedOnly || (view === "review" && (status !== "all" || recipe !== "all")));

  return {
    ready,
    view, setView, direction,
    prefs, setPrefs,
    saved, toggleSaved, savedOnly, setSavedOnly,
    activeId, icon, select, step, stepNonce, setActiveId,
    sheetOpen, setSheetOpen,
    status, setStatus, recipe, setRecipe, playbackRate, setPlaybackRate, reviewCounts,
    appearance, setAppearance,
    list, clearFilters, filtersActive, refreshLibrary: g.retry,
    baseOf, specOf, isModified, statusOf, editSpec, resetSpec, persist, openInStudio, remapIconIds,
    partId, setPartId, partHover, setPartHover, inspecting, setInspecting,
    toasts, toast,
  };
}

export type OnePage = ReturnType<typeof useOnePage>;
