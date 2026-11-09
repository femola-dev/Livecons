"use client";

import "dialkit/styles.css";
import { DialRoot } from "dialkit";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LiveIcon, type LiveIconHandle } from "@/components/LiveIcon";
import { PanelBridge } from "@/components/motion/PanelBridge";
import { DIAL_ACTIONS, sameMotion, shapeKey } from "@/lib/motion/dial";
import { RECIPES } from "@/lib/motion/recipes";
import type { MotionSpec } from "@/lib/motion/types";
import type { SemanticPath } from "@/lib/types";

export interface SpikeIcon {
  key: string;
  name: string;
  variant: "Lined" | "Filled";
  paths: SemanticPath[];
  viewBox: string;
  spec: MotionSpec;
}

const holds = (spec: MotionSpec) => spec.parts.some((p) => RECIPES[p.recipe].hold);
const summary = (spec: MotionSpec) =>
  Array.from(new Set(spec.parts.map((p) => RECIPES[p.recipe].label))).join(" + ");

/* ------------------------------------------------------------------ tiles */

function Tile({
  item,
  spec,
  selected,
  onSelect,
}: {
  item: SpikeIcon;
  spec: MotionSpec;
  selected: boolean;
  onSelect: () => void;
}) {
  const ref = useRef<LiveIconHandle>(null);
  return (
    <button
      type="button"
      onMouseEnter={() => spec.trigger === "hover" && ref.current?.startAnimation()}
      onMouseLeave={() => spec.trigger === "hover" && ref.current?.stopAnimation()}
      onFocus={() => spec.trigger === "hover" && ref.current?.startAnimation()}
      onBlur={() => spec.trigger === "hover" && ref.current?.stopAnimation()}
      onClick={() => {
        onSelect();
        if (spec.trigger === "click") ref.current?.replay();
      }}
      aria-pressed={selected}
      className={`group flex flex-col items-center gap-3 rounded-2xl border px-3 pb-3 pt-6 text-left transition-colors duration-150 ${
        selected
          ? "border-cyan-400/50 bg-cyan-400/[0.06]"
          : "border-white/[0.07] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]"
      }`}
    >
      <LiveIcon
        ref={ref}
        paths={item.paths}
        viewBox={item.viewBox}
        spec={spec}
        size={40}
        className="text-slate-100"
      />
      <span className="flex w-full flex-col items-center gap-0.5">
        <span className="max-w-full truncate text-[12px] font-medium text-slate-200">{item.name}</span>
        <span className="text-[10.5px] text-slate-500">
          {item.variant} · {summary(spec)}
        </span>
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ studio */

export function SpikeStudio({ items, ownerMode }: { items: SpikeIcon[]; ownerMode: boolean }) {
  const defaults = useMemo(
    () => Object.fromEntries(items.map((i) => [i.key, i.spec])) as Record<string, MotionSpec>,
    [items]
  );
  const [specs, setSpecs] = useState(defaults);
  const [selectedKey, setSelectedKey] = useState(items[0]?.key ?? "");
  const [resetNonce, setResetNonce] = useState(0);
  const [hoverPart, setHoverPart] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const previewRef = useRef<LiveIconHandle>(null);

  const selected = items.find((i) => i.key === selectedKey) ?? items[0];
  const spec = specs[selected.key];
  const modified = !sameMotion(spec, defaults[selected.key]);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1600);
  }, []);

  // Play the preview once; hold recipes (e.g. a gear turn) are released after a beat.
  const playPreview = useCallback(() => {
    previewRef.current?.replay();
    if (holds(spec) && spec.trigger !== "loop") {
      window.setTimeout(() => previewRef.current?.stopAnimation(), 1100);
    }
  }, [spec]);

  // Auto-replay whenever the motion changes in the panel.
  const specJson = JSON.stringify(spec);
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    if (spec.trigger === "loop" || spec.trigger === "mount") return;
    const t = window.setTimeout(playPreview, 220);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [specJson]);

  const onAction = useCallback(
    async (action: string) => {
      if (action === DIAL_ACTIONS.replay) playPreview();
      if (action === DIAL_ACTIONS.reset) {
        setSpecs((s) => ({ ...s, [selected.key]: defaults[selected.key] }));
        setResetNonce((n) => n + 1);
      }
      if (action === DIAL_ACTIONS.copy) {
        await navigator.clipboard.writeText(JSON.stringify(spec, null, 2));
        flash("Spec copied");
      }
      if (action === DIAL_ACTIONS.save) {
        const res = await fetch("/api/motion", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(spec),
        });
        flash(res.ok ? "Saved as default" : "Save failed");
      }
    },
    [playPreview, selected.key, defaults, spec, flash]
  );

  const panelId = `${shapeKey(spec)}#${resetNonce}`;

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:px-8">
      <section className="min-w-0">
        <header className="mb-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-400/90">
            Motion spike
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
            Five icons on the new motion system
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-slate-400">
            Hover a tile to play it. Select one to tune it in the panel; edits replay automatically
            and show up on the tile too.
          </p>
        </header>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {items.map((item) => (
            <Tile
              key={item.key}
              item={item}
              spec={specs[item.key]}
              selected={item.key === selected.key}
              onSelect={() => setSelectedKey(item.key)}
            />
          ))}
        </div>

        <div
          className="relative mt-6 flex h-[320px] cursor-pointer items-center justify-center rounded-3xl border border-white/[0.07] bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:16px_16px]"
          onMouseEnter={() => spec.trigger === "hover" && previewRef.current?.startAnimation()}
          onMouseLeave={() => spec.trigger === "hover" && previewRef.current?.stopAnimation()}
          onClick={() => spec.trigger === "click" && playPreview()}
        >
          <LiveIcon
            ref={previewRef}
            paths={selected.paths}
            viewBox={selected.viewBox}
            spec={spec}
            size={160}
            highlightPartId={hoverPart}
            showOrigin={hoverPart !== null}
            className="text-slate-50"
          />
          <div className="absolute left-4 top-4 flex items-center gap-2 text-[12px] text-slate-400">
            <span className="font-medium text-slate-200">{selected.name}</span>
            <span>·</span>
            <span>{selected.variant}</span>
            {modified && (
              <span className="rounded-md border border-amber-400/30 bg-amber-400/10 px-1.5 py-0.5 text-[10.5px] font-medium text-amber-300">
                Modified
              </span>
            )}
          </div>
          <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center gap-1.5">
            {spec.parts.map((p) => (
              <span
                key={p.id}
                onMouseEnter={() => setHoverPart(p.id)}
                onMouseLeave={() => setHoverPart(null)}
                className="rounded-lg border border-white/10 bg-black/30 px-2 py-1 text-[11px] text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200"
              >
                {p.label} <span className="text-slate-500">{RECIPES[p.recipe].label}</span>
              </span>
            ))}
            <span className="ml-auto text-[11px] text-slate-500">
              {spec.trigger === "hover" ? "Hover to play" : spec.trigger === "click" ? "Click to play" : spec.trigger}
            </span>
          </div>
        </div>

        <details className="mt-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-sm text-slate-300">
          <summary className="cursor-pointer select-none text-[12.5px] font-medium text-slate-300">
            Motion spec (JSON)
          </summary>
          <pre className="mt-3 max-h-80 overflow-auto text-[11.5px] leading-relaxed text-slate-400">
            {JSON.stringify(spec, null, 2)}
          </pre>
        </details>
      </section>

      <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
        <PanelBridge
          key={panelId}
          panelId={panelId}
          spec={spec}
          title={`${selected.name} · ${selected.variant}`}
          ownerMode={ownerMode}
          onChange={(next) => setSpecs((s) => ({ ...s, [selected.key]: next }))}
          onAction={onAction}
        />
        <DialRoot mode="inline" theme="dark" productionEnabled />
        {toast && (
          <div className="mt-3 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-[12.5px] text-emerald-300">
            {toast}
          </div>
        )}
      </aside>
    </div>
  );
}
