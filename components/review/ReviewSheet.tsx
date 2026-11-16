"use client";

import "dialkit/styles.css";
import { DialRoot } from "dialkit";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LiveIcon, type LiveIconHandle, type RenderPath } from "@/components/icon/LiveIcon";
import { PanelBridge } from "@/components/studio/PanelBridge";
import { DIAL_ACTIONS, sameMotion, shapeKey } from "@/lib/motion/dial";
import { RECIPES } from "@/lib/motion/recipes";
import type { IconStyle, MotionSpec } from "@/lib/motion/types";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/Button";
import { Chip, Segmented } from "@/components/ui/Controls";
import { SearchField, Select } from "@/components/ui/Display";
import { useTheme } from "@/components/ui/Theme";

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
  auto: { dot: "bg-fg-subtle", label: "Auto" },
  reviewed: { dot: "bg-success", label: "Reviewed" },
  custom: { dot: "bg-accent", label: "Custom" },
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
  playbackRate,
}: {
  item: ReviewItem;
  spec: MotionSpec;
  selected: boolean;
  playbackRate: number;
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
      onFocus={() => hover && ref.current?.startAnimation()}
      onBlur={() => hover && ref.current?.stopAnimation()}
      onClick={() => {
        onSelect(item.key);
        if (spec.trigger === "click") ref.current?.replay();
      }}
      aria-pressed={selected}
      title={`${item.name} — ${motionLabel(spec)}`}
      className={cn(
        "relative flex flex-col items-center gap-2 rounded-tile border px-1.5 pb-2 pt-4 [contain-intrinsic-size:auto_100px] [content-visibility:auto] transition-colors duration-150",
        "focus-visible:outline-none focus-visible:ring-2",
        selected
          ? "border-line-selected bg-accent-subtle text-fg-accent"
          : "border-line bg-tile text-fg hover:border-line-hover hover:bg-tile-hover"
      )}
    >
      <span className={`absolute right-2 top-2 h-1.5 w-1.5 rounded-full ${STATUS_STYLE[spec.status].dot}`} />
      <LiveIcon ref={ref} paths={item.paths} viewBox={item.viewBox} spec={spec} size={30} playbackRate={playbackRate} />
      <span className="w-full truncate text-center text-xs leading-tight text-fg-muted">{item.name}</span>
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
  const [playbackRate, setPlaybackRate] = useState(1);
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

  const selected = filtered.find((i) => i.key === selectedKey) ?? filtered[0] ?? null;
  const spec = selected ? specs[selected.key] : null;
  const modified = selected && spec ? !sameMotion(spec, saved[selected.key]) : false;

  const flash = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1600);
  }, []);

  const playPreview = useCallback(() => {
    if (!spec) return;
    previewRef.current?.replay();
    if (holds(spec) && spec.trigger !== "loop") window.setTimeout(() => previewRef.current?.stopAnimation(), 1000 / playbackRate);
  }, [spec, playbackRate]);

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
        if (holds(specs[item.key])) window.setTimeout(() => h?.stopAnimation(), 900 / playbackRate);
      }, i * step)
    );
  }, [filtered, specs, playbackRate]);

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
    // Approval is explicit, including when the owner has adjusted the motion.
    const ok = await persist({ ...spec, status: "reviewed" }, modified ? "Saved and approved" : "Marked reviewed");
    if (ok) step(1);
  }, [ownerMode, spec, modified, persist, step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, select, [role=combobox], [role=listbox], [contenteditable], [class*='dialkit']")) return;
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
  const { theme } = useTheme();

  return (
    <div className="mx-auto grid max-w-[1440px] gap-8 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:px-8">
      <section className="min-w-0">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-fg">Motion review</h1>
            <p className="mt-2 text-sm text-fg-muted">
              <span className="font-mono tabular-nums text-fg">{counts.reviewed}</span> of{" "}
              <span className="font-mono tabular-nums">{counts.all}</span> {variant} icons approved · {counts.custom} custom motions ready to review
              {ownerMode && (
                <span className="hidden sm:inline">
                  {" "}
                  · <kbd className="font-mono">J</kbd>/<kbd className="font-mono">K</kbd> move,{" "}
                  <kbd className="font-mono">R</kbd> approve, <kbd className="font-mono">Space</kbd> replay
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
          <Select aria-label="Playback speed" value={String(playbackRate)} onValueChange={(value) => setPlaybackRate(Number(value))}>
            <option value="1">1× speed</option>
            <option value="0.5">0.5× speed</option>
            <option value="0.1">0.1× speed</option>
          </Select>
          <Button variant="secondary" onClick={playWave}>
            Play all <span className="font-mono tabular-nums text-fg-muted">{filtered.length}</span>
          </Button>
          </div>
        </header>

        <div className="sticky top-16 z-10 -mx-1 mb-4 flex flex-wrap items-center gap-2 bg-app px-1 py-3">
          <SearchField
            wrapperClassName="w-full sm:w-56"
            className="h-8 pr-9 text-[13px]"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onClear={() => setQuery("")}
            placeholder="Search icons"
            aria-label="Search icons"
          />
          <Segmented
            size="sm"
            label="Icon style"
            value={variant}
            onChange={setVariant}
            options={(["Lined", "Filled"] as IconStyle[]).map((v) => ({ value: v, label: v }))}
          />
          <span className="mx-1 h-5 w-px bg-line" />
          {(["all", "auto", "reviewed", "custom"] as StatusFilter[]).map((s) => (
            <Chip key={s} selected={status === s} onClick={() => setStatus(s)}>
              {s !== "all" && <span className={cn("h-1.5 w-1.5 rounded-full", STATUS_STYLE[s].dot)} />}
              {s === "all" ? "All" : STATUS_STYLE[s].label}
              <span className="font-mono text-xs tabular-nums text-fg-subtle">{counts[s]}</span>
            </Chip>
          ))}
          <span className="mx-1 h-5 w-px bg-line" />
          <Select value={category} onValueChange={(value) => setCategory(value)} aria-label="Category">
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
          <Select value={recipe} onValueChange={(value) => setRecipe(value)} aria-label="Motion recipe">
            <option value="all">Any motion</option>
            {recipeOptions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </Select>
        </div>

        {filtered.length === 0 ? (
          <p className="rounded-panel border border-dashed border-line-control py-16 text-center text-sm text-fg-muted">
            No icons match these filters.
          </p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2">
            {filtered.map((item) => (
              <Tile
                key={item.key}
                item={item}
                spec={specs[item.key]}
                selected={item.key === selected?.key}
                onSelect={onSelect}
                register={register}
                playbackRate={playbackRate}
              />
            ))}
          </div>
        )}
      </section>

      <aside className="min-w-0 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto">
        {selected && spec ? (
          <div className="rounded-panel border border-line bg-tile p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold text-fg">{selected.name}</h2>
                <p className="text-xs text-fg-subtle">
                  {selected.category} · {selected.variant} · {spec.source ?? "hand-tuned"}
                </p>
              </div>
              <span className="flex h-6 shrink-0 items-center gap-1.5 rounded-md bg-track px-2 text-xs font-medium text-fg-muted">
                <span className={cn("h-1.5 w-1.5 rounded-full", modified ? "bg-warning" : STATUS_STYLE[spec.status].dot)} />
                {modified ? "Modified" : STATUS_STYLE[spec.status].label}
              </span>
            </div>
            {spec.intent && <p className="mb-4 text-sm leading-relaxed text-fg-muted">{spec.intent}</p>}
            <button
              type="button"
              aria-label="Replay preview"
              className="canvas-dots flex h-[200px] w-full items-center justify-center rounded-tile border border-line text-fg focus-visible:outline-none focus-visible:ring-2"
              onMouseEnter={() => spec.trigger === "hover" && previewRef.current?.startAnimation()}
              onMouseLeave={() => spec.trigger === "hover" && previewRef.current?.stopAnimation()}
              onClick={playPreview}
            >
              <LiveIcon ref={previewRef} paths={selected.paths} viewBox={selected.viewBox} spec={spec} size={112} playbackRate={playbackRate} />
            </button>
            <div className="my-4 flex gap-2">
              {ownerMode && (
                <Button variant="primary" className="flex-1" onClick={markReviewed}>
                  {modified ? "Save & approve" : "Approve & next"}
                  <kbd className="font-mono text-xs opacity-70">R</kbd>
                </Button>
              )}
              <Button variant="secondary" onClick={() => step(-1)} aria-label="Previous icon (K)">
                Prev <kbd className="font-mono text-xs text-fg-subtle">K</kbd>
              </Button>
              <Button variant="secondary" onClick={() => step(1)} aria-label="Next icon (J)">
                Next <kbd className="font-mono text-xs text-fg-subtle">J</kbd>
              </Button>
            </div>
            {toast && (
              <div role="status" className="mb-4 flex items-center gap-2 rounded-lg bg-track px-3 py-2 text-sm text-fg">
                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                {toast}
              </div>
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
            <DialRoot mode="inline" theme={theme} productionEnabled />
          </div>
        ) : (
          <p className="rounded-panel border border-line p-6 text-sm text-fg-muted">Select an icon to tune it.</p>
        )}
      </aside>
    </div>
  );
}
