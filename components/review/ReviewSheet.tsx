"use client";

import "dialkit/styles.css";
import { DialRoot } from "dialkit";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LiveIcon, type LiveIconHandle, type RenderPath } from "@/components/LiveIcon";
import { PanelBridge } from "@/components/motion/PanelBridge";
import { DIAL_ACTIONS, sameMotion, shapeKey } from "@/lib/motion/dial";
import { RECIPES } from "@/lib/motion/recipes";
import type { IconStyle, MotionSpec } from "@/lib/motion/types";

export interface ReviewItem {
  key: string;
  id: string;
  name: string;
  category: string;
  variant: IconStyle;
  viewBox: string;
  paths: RenderPath[];
}

type StatusFilter = "all" | MotionSpec["status"];

const STATUS_STYLE: Record<MotionSpec["status"], { dot: string; label: string }> = {
  auto: { dot: "bg-slate-500", label: "Auto" },
  reviewed: { dot: "bg-emerald-400", label: "Reviewed" },
  custom: { dot: "bg-cyan-400", label: "Custom" },
};

const holds = (spec: MotionSpec) => spec.parts.some((p) => RECIPES[p.recipe].hold);
const motionLabel = (spec: MotionSpec) =>
  Array.from(new Set(spec.parts.map((p) => RECIPES[p.recipe].label))).join(" + ");

/* ------------------------------------------------------------------ tile */

const Tile = memo(function Tile({
  item,
  spec,
  selected,
  onSelect,
  register,
}: {
  item: ReviewItem;
  spec: MotionSpec;
  selected: boolean;
  onSelect: (key: string) => void;
  register: (key: string, handle: LiveIconHandle | null) => void;
}) {
  const ref = useRef<LiveIconHandle>(null);
  useEffect(() => {
    register(item.key, ref.current);
    return () => register(item.key, null);
  }, [item.key, register]);

  const hover = spec.trigger === "hover";
  return (
    <button
      type="button"
      data-key={item.key}
      onMouseEnter={() => hover && ref.current?.startAnimation()}
      onMouseLeave={() => hover && ref.current?.stopAnimation()}
      onClick={() => {
        onSelect(item.key);
        if (spec.trigger === "click") ref.current?.replay();
      }}
      aria-pressed={selected}
      title={`${item.name} — ${motionLabel(spec)}`}
      className={`relative flex flex-col items-center gap-2 rounded-xl border px-1.5 pb-2 pt-4 [contain-intrinsic-size:auto_96px] [content-visibility:auto] transition-colors duration-150 ${
        selected
          ? "border-cyan-400/60 bg-cyan-400/[0.07]"
          : "border-white/[0.06] bg-white/[0.015] hover:border-white/20 hover:bg-white/[0.04]"
      }`}
    >
      <span className={`absolute right-2 top-2 h-1.5 w-1.5 rounded-full ${STATUS_STYLE[spec.status].dot}`} />
      <LiveIcon ref={ref} paths={item.paths} viewBox={item.viewBox} spec={spec} size={30} className="text-slate-100" />
      <span className="w-full truncate text-center text-[10.5px] leading-tight text-slate-400">{item.name}</span>
    </button>
  );
});

/* ------------------------------------------------------------------ sheet */

export function ReviewSheet({
  items,
  initialSpecs,
  ownerMode,
}: {
  items: ReviewItem[];
  initialSpecs: Record<string, MotionSpec>;
  ownerMode: boolean;
}) {
  const [variant, setVariant] = useState<IconStyle>("Lined");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [category, setCategory] = useState("All");
  const [recipe, setRecipe] = useState("all");
  const [query, setQuery] = useState("");
  const [specs, setSpecs] = useState(initialSpecs);
  const [saved, setSaved] = useState(initialSpecs);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const handles = useRef(new Map<string, LiveIconHandle | null>());
  const previewRef = useRef<LiveIconHandle>(null);
  const waveTimers = useRef<number[]>([]);

  const register = useCallback((key: string, h: LiveIconHandle | null) => {
    if (h) handles.current.set(key, h);
    else handles.current.delete(key);
  }, []);

  const categories = useMemo(() => ["All", ...Array.from(new Set(items.map((i) => i.category)))], [items]);
  const recipeOptions = useMemo(
    () => Object.values(RECIPES).filter((r) => r.id !== "none").map((r) => ({ id: r.id, label: r.label })),
    []
  );

  const inVariant = useMemo(() => items.filter((i) => i.variant === variant), [items, variant]);
  const counts = useMemo(() => {
    const c = { all: inVariant.length, auto: 0, reviewed: 0, custom: 0 };
    for (const i of inVariant) c[specs[i.key].status]++;
    return c;
  }, [inVariant, specs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return inVariant.filter((i) => {
      const s = specs[i.key];
      if (status !== "all" && s.status !== status) return false;
      if (category !== "All" && i.category !== category) return false;
      if (recipe !== "all" && !s.parts.some((p) => p.recipe === recipe)) return false;
      if (q && !i.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [inVariant, specs, status, category, recipe, query]);

  const selected = items.find((i) => i.key === selectedKey) ?? filtered[0] ?? null;
  const spec = selected ? specs[selected.key] : null;
  const modified = selected && spec ? !sameMotion(spec, saved[selected.key]) : false;

  const flash = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1600);
  }, []);

  const playPreview = useCallback(() => {
    if (!spec) return;
    previewRef.current?.replay();
    if (holds(spec) && spec.trigger !== "loop") window.setTimeout(() => previewRef.current?.stopAnimation(), 1000);
  }, [spec]);

  // Replay the preview whenever the motion changes.
  const specJson = JSON.stringify(spec);
  const lastKey = useRef<string | null>(null);
  useEffect(() => {
    const key = selected?.key ?? null;
    if (lastKey.current !== key) {
      lastKey.current = key;
      return;
    }
    if (!spec || spec.trigger === "loop" || spec.trigger === "mount") return;
    const t = window.setTimeout(playPreview, 220);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [specJson]);

  const playWave = useCallback(() => {
    waveTimers.current.forEach((t) => window.clearTimeout(t));
    const step = Math.min(30, 5000 / Math.max(1, filtered.length));
    waveTimers.current = filtered.map((item, i) =>
      window.setTimeout(() => {
        const h = handles.current.get(item.key);
        h?.replay();
        if (holds(specs[item.key])) window.setTimeout(() => h?.stopAnimation(), 900);
      }, i * step)
    );
  }, [filtered, specs]);

  const persist = useCallback(
    async (next: MotionSpec, message: string) => {
      if (!selected) return false;
      const res = await fetch("/api/motion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (!res.ok) {
        flash("Save failed");
        return false;
      }
      const stored = { ...next, status: next.status === "reviewed" ? "reviewed" : "custom" } as MotionSpec;
      setSpecs((s) => ({ ...s, [selected.key]: stored }));
      setSaved((s) => ({ ...s, [selected.key]: stored }));
      flash(message);
      return true;
    },
    [selected, flash]
  );

  const step = useCallback(
    (dir: 1 | -1) => {
      if (!filtered.length) return;
      const idx = selected ? filtered.findIndex((i) => i.key === selected.key) : -1;
      const next = filtered[(idx + dir + filtered.length) % filtered.length];
      setSelectedKey(next.key);
      document.querySelector(`[data-key="${CSS.escape(next.key)}"]`)?.scrollIntoView({ block: "nearest" });
    },
    [filtered, selected]
  );

  const markReviewed = useCallback(async () => {
    if (!ownerMode || !spec) return;
    // Edited motion is saved as custom; untouched motion is approved as reviewed.
    const ok = await persist({ ...spec, status: modified ? "custom" : "reviewed" }, modified ? "Saved as custom" : "Marked reviewed");
    if (ok) step(1);
  }, [ownerMode, spec, modified, persist, step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, select, [contenteditable], [class*='dialkit']")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "j") step(1);
      else if (e.key === "k") step(-1);
      else if (e.key === "r") markReviewed();
      else if (e.key === " ") {
        e.preventDefault();
        playPreview();
      } else return;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, markReviewed, playPreview]);

  const onAction = useCallback(
    async (action: string) => {
      if (!selected || !spec) return;
      if (action === DIAL_ACTIONS.replay) playPreview();
      if (action === DIAL_ACTIONS.reset) {
        setSpecs((s) => ({ ...s, [selected.key]: saved[selected.key] }));
        setNonce((n) => n + 1);
      }
      if (action === DIAL_ACTIONS.copy) {
        await navigator.clipboard.writeText(JSON.stringify(spec, null, 2));
        flash("Spec copied");
      }
      if (action === DIAL_ACTIONS.save) await persist({ ...spec, status: "custom" }, "Saved as default");
    },
    [selected, spec, saved, playPreview, flash, persist]
  );

  const onSelect = useCallback((key: string) => setSelectedKey(key), []);
  const chip = (active: boolean) =>
    `rounded-lg border px-2.5 py-1 text-[12px] transition-colors duration-150 ${
      active ? "border-cyan-400/50 bg-cyan-400/10 text-cyan-200" : "border-white/10 text-slate-400 hover:border-white/20 hover:text-slate-200"
    }`;

  return (
    <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:px-8">
      <section className="min-w-0">
        <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-400/90">Motion review</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">Contact sheet</h1>
            <p className="mt-1 text-sm text-slate-400">
              {counts.reviewed + counts.custom} of {counts.all} {variant} icons signed off
              {ownerMode ? " · J/K to move, R to approve, Space to replay" : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={playWave}
            className="rounded-xl bg-white px-3.5 py-2 text-[13px] font-medium text-slate-900 transition-transform duration-150 active:scale-[0.97]"
          >
            Play all ({filtered.length})
          </button>
        </header>

        <div className="sticky top-16 z-10 -mx-1 mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-white/[0.06] bg-[#090b10]/90 p-2 backdrop-blur">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search icons"
            className="h-8 w-40 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 text-[12.5px] text-slate-200 placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
          />
          {(["Lined", "Filled"] as IconStyle[]).map((v) => (
            <button key={v} type="button" className={chip(variant === v)} onClick={() => setVariant(v)}>
              {v}
            </button>
          ))}
          <span className="mx-1 h-5 w-px bg-white/10" />
          {(["all", "auto", "reviewed", "custom"] as StatusFilter[]).map((s) => (
            <button key={s} type="button" className={chip(status === s)} onClick={() => setStatus(s)}>
              {s === "all" ? "All" : STATUS_STYLE[s].label} <span className="tabular-nums text-slate-500">{counts[s]}</span>
            </button>
          ))}
          <span className="mx-1 h-5 w-px bg-white/10" />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-8 rounded-lg border border-white/10 bg-[#0d1017] px-2 text-[12.5px] text-slate-300"
          >
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            value={recipe}
            onChange={(e) => setRecipe(e.target.value)}
            className="h-8 rounded-lg border border-white/10 bg-[#0d1017] px-2 text-[12.5px] text-slate-300"
          >
            <option value="all">Any motion</option>
            {recipeOptions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <p className="py-16 text-center text-sm text-slate-500">No icons match these filters.</p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-2">
            {filtered.map((item) => (
              <Tile
                key={item.key}
                item={item}
                spec={specs[item.key]}
                selected={item.key === selected?.key}
                onSelect={onSelect}
                register={register}
              />
            ))}
          </div>
        )}
      </section>

      <aside className="min-w-0 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto">
        {selected && spec ? (
          <>
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-[15px] font-semibold text-white">{selected.name}</h2>
                <p className="text-[12px] text-slate-500">
                  {selected.category} · {selected.variant} · {spec.source ?? "hand-tuned"}
                </p>
              </div>
              <span className="flex shrink-0 items-center gap-1.5 rounded-md border border-white/10 px-1.5 py-0.5 text-[11px] text-slate-300">
                <span className={`h-1.5 w-1.5 rounded-full ${STATUS_STYLE[spec.status].dot}`} />
                {modified ? "Modified" : STATUS_STYLE[spec.status].label}
              </span>
            </div>
            <div
              className="flex h-[200px] cursor-pointer items-center justify-center rounded-2xl border border-white/[0.07] bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:14px_14px]"
              onMouseEnter={() => spec.trigger === "hover" && previewRef.current?.startAnimation()}
              onMouseLeave={() => spec.trigger === "hover" && previewRef.current?.stopAnimation()}
              onClick={playPreview}
            >
              <LiveIcon ref={previewRef} paths={selected.paths} viewBox={selected.viewBox} spec={spec} size={112} className="text-slate-50" />
            </div>
            <div className="my-3 flex gap-2">
              {ownerMode && (
                <button
                  type="button"
                  onClick={markReviewed}
                  className="flex-1 rounded-xl bg-emerald-400/90 px-3 py-2 text-[12.5px] font-medium text-emerald-950 transition-transform duration-150 active:scale-[0.97]"
                >
                  {modified ? "Save & next" : "Approve & next"} <span className="opacity-60">R</span>
                </button>
              )}
              <button type="button" onClick={() => step(-1)} className="rounded-xl border border-white/10 px-3 py-2 text-[12.5px] text-slate-300 hover:border-white/20">
                Prev <span className="text-slate-500">K</span>
              </button>
              <button type="button" onClick={() => step(1)} className="rounded-xl border border-white/10 px-3 py-2 text-[12.5px] text-slate-300 hover:border-white/20">
                Next <span className="text-slate-500">J</span>
              </button>
            </div>
            {toast && (
              <div className="mb-3 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-[12.5px] text-emerald-300">{toast}</div>
            )}
            <PanelBridge
              key={`${shapeKey(spec)}#${nonce}`}
              panelId={`${shapeKey(spec)}#${nonce}`}
              spec={spec}
              title={`${selected.name} · ${selected.variant}`}
              ownerMode={ownerMode}
              onChange={(next) => setSpecs((s) => ({ ...s, [selected.key]: next }))}
              onAction={onAction}
            />
            <DialRoot mode="inline" theme="dark" productionEnabled />
          </>
        ) : (
          <p className="rounded-2xl border border-white/[0.07] p-6 text-sm text-slate-500">Select an icon to tune it.</p>
        )}
      </aside>
    </div>
  );
}
