"use client";

import { AnimatePresence, motion } from "motion/react";
import React from "react";
import { Slider } from "@/components/ui/Controls";
import { Select } from "@/components/ui/Dropdown";
import { Icon } from "@/components/ui/brand-icons";
import { FEELS, anchorPoint, friendlyLabel, boundsOf, durationOf, feelOf, pathIdsOf, withDuration, withFeel, withRecipe, type Feel } from "@/lib/motion/edit";
import { RECIPES, resolveParams, type ParamDef } from "@/lib/motion/recipes";
import type { MotionPart, MotionSpec, ParamValue, RecipeId } from "@/lib/motion/types";
import type { IconMetadata, IconVariant } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { Pressable, Segmented, Swap } from "./micro";
import { useSprings } from "./physics";
import type { OnePage } from "./useOnePage";

const TRIGGERS = [
  { value: "hover", label: "Hover" },
  { value: "click", label: "Click" },
  { value: "loop", label: "Loop" },
  { value: "mount", label: "Mount" },
] as const;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, " ");
const ring = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

const Heading = ({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) => (
  <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-medium text-fg-muted">
    <span>{children}</span>
    {aside && <span className="truncate font-normal text-fg-subtle">{aside}</span>}
  </div>
);

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex min-h-9 items-center justify-between gap-3">
    <span className="shrink-0 text-xs text-fg-muted">{label}</span>
    {children}
  </div>
);

/** One recipe setting, drawn as the smallest control that fits it. */
function Param({ def, value, onChange }: { def: ParamDef; value: ParamValue; onChange: (value: ParamValue) => void }) {
  if (def.kind === "number") return <Slider label={def.label} value={Number(value)} min={def.min} max={def.max} step={def.step} onChange={onChange} />;
  if (def.kind === "toggle") {
    return <Row label={def.label}><Segmented size="sm" label={def.label} value={value ? "on" : "off"} onChange={(v) => onChange(v === "on")} options={[{ value: "off", label: "Off" }, { value: "on", label: "On" }]} /></Row>;
  }
  if (def.options.length <= 3) {
    return <Row label={def.label}><Segmented size="sm" label={def.label} value={String(value)} onChange={onChange} options={def.options.map((o) => ({ value: o, label: cap(o) }))} /></Row>;
  }
  return (
    <Row label={def.label}>
      <Select aria-label={def.label} value={String(value)} onValueChange={onChange} className="h-8 w-[140px] text-xs">
        {def.options.map((o) => <option key={o} value={o}>{cap(o)}</option>)}
      </Select>
    </Row>
  );
}

/**
 * Tune motion, sized to fit without scrolling: when it plays, which part is selected, and that part's
 * motion, feel, timing and pivot. Strokes are picked on the stage with Inspect.
 */
export function TunePanel({ s, icon, variant, spec, studio }: { s: OnePage; icon: IconMetadata; variant: IconVariant; spec: MotionSpec; studio: boolean }) {
  const { band, glide, reduced } = useSprings();
  const paths = icon.variants[variant]?.paths ?? [];
  const part = spec.parts.find((p) => p.id === s.partId) ?? spec.parts[0] ?? null;

  const edit = (next: Partial<MotionSpec>) => s.editSpec({ ...spec, ...next });
  const patch = (changes: Partial<MotionPart>) => part && edit({ parts: spec.parts.map((p) => (p.id === part.id ? { ...p, ...changes } : p)) });
  const remove = () => {
    if (!part) return;
    edit({ parts: spec.parts.filter((p) => p.id !== part.id) });
    s.setPartId(null);
    s.toast(`${friendlyLabel(part.label)} no longer moves`);
  };

  const recipe = part ? RECIPES[part.recipe] : null;
  const params = part ? resolveParams(part.recipe, part.params) : {};
  const expressive = recipe && "expressive" in recipe.params ? params.expressive === true : null;
  const feel = part ? feelOf(part.transition) : null;
  const box = part ? boundsOf(pathIdsOf(part, paths), paths) : null;

  return (
    <div className="space-y-4">
      {studio && (
        <Pressable tone="primary" size="lg" className={cn("w-full", s.inspecting && "ring-2 ring-accent ring-offset-2 ring-offset-app")} aria-pressed={s.inspecting}
          title={s.inspecting ? "Stop picking strokes (I or Esc)" : "Click a stroke on the icon to tune its motion (I)"} onClick={() => s.setInspecting(!s.inspecting)}>
          <Swap id={s.inspecting ? "on" : "off"}>{s.inspecting ? <Icon.check size={15} /> : <Icon.cursor size={15} />}</Swap>
          Customize Motion
          <span className="ml-auto font-mono text-[10px] opacity-70">{s.inspecting ? "Esc" : "I"}</span>
        </Pressable>
      )}
      <div>
        <Heading>Plays on</Heading>
        <Segmented size="sm" label="Motion trigger" className="flex w-full" value={spec.trigger} onChange={(trigger) => edit({ trigger })} options={TRIGGERS.map((t) => ({ ...t }))} />
        {spec.trigger === "loop" && <div className="mt-2"><Slider label="Loop pause" value={spec.loopDelay} min={0} max={3} step={0.05} onChange={(loopDelay) => edit({ loopDelay })} format={(v) => `${v} s`} /></div>}
      </div>

      <div>
        <Heading aside={studio && s.inspecting ? "Click a stroke on the stage" : `${spec.parts.length} moving`}>Moving parts</Heading>
        {spec.parts.length ? (
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Moving parts">
            {spec.parts.map((item) => {
              const active = item.id === part?.id;
              return (
                <button key={item.id} type="button" role="radio" aria-checked={active} onClick={() => s.setPartId(item.id)}
                  onMouseEnter={() => s.setPartHover(item.id)} onMouseLeave={() => s.setPartHover(null)}
                  className={cn("relative flex h-8 max-w-full items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors duration-150", ring,
                    active ? "border-transparent text-fg-accent" : "border-line-control text-fg hover:border-line-hover")}>
                  {active && <motion.span layoutId="op-tune-part" transition={glide} className="absolute inset-0 rounded-lg bg-accent-subtle ring-1 ring-inset ring-accent" />}
                  <span className="relative truncate">{friendlyLabel(item.label)}</span>
                  <span className={cn("relative shrink-0", active ? "text-fg-accent/70" : "text-fg-subtle")}>{RECIPES[item.recipe].label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-xs leading-relaxed text-fg-muted">Nothing moves yet. {studio ? "Use Customize Motion and pick a stroke to animate it." : "Open this icon in Studio to add motion."}</p>
        )}
      </div>

      <AnimatePresence mode="popLayout" initial={false}>
        {part && recipe && (
          <motion.div key={part.id} className="space-y-2 rounded-2xl border border-line p-3"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={band}>
            <div className="flex items-center gap-1.5">
              <Select aria-label={`${friendlyLabel(part.label)} motion`} value={part.recipe} onValueChange={(id) => patch(withRecipe(part, id as RecipeId))} className="h-9 min-w-0 flex-1">
                {Object.values(RECIPES).filter((r) => variant === "Lined" || !r.pathLevel).map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
              </Select>
              {expressive !== null && (
                <button type="button" aria-pressed={expressive} title="Wind-up, big move, springy settle" onClick={() => patch({ params: { ...part.params, expressive: !expressive } })}
                  className={cn("h-9 shrink-0 rounded-[10px] border px-2.5 text-xs font-medium transition-colors duration-150", ring,
                    expressive ? "border-transparent bg-accent-subtle text-fg-accent" : "border-line-control text-fg-muted hover:text-fg")}>
                  Expressive
                </button>
              )}
              <button type="button" aria-label={`Stop animating ${part.label}`} title="Stop animating this part" onClick={remove}
                className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-fg-muted transition-colors duration-150 hover:bg-track hover:text-fg", ring)}>
                <Icon.trash size={15} />
              </button>
            </div>

            {Object.entries(recipe.params).filter(([key]) => key !== "expressive").map(([key, def]) => (
              <Param key={`${part.recipe}-${key}`} def={def} value={params[key]} onChange={(value) => patch({ params: { ...part.params, [key]: value } })} />
            ))}

            {part.recipe !== "none" && <>
              <div className="pt-1">
                <Segmented size="sm" label="Feel" className="flex w-full" value={(feel ?? "custom") as Feel /* a hand-tuned curve leaves no feel selected */} onChange={(next: Feel) => patch({ transition: withFeel(part.transition, next) })}
                  options={FEELS.map((f) => ({ value: f.value, label: f.label, title: f.title }))} />
              </div>
              <Slider label="Duration" value={durationOf(part.transition)} min={0.2} max={2} step={0.05} onChange={(d) => patch({ transition: withDuration(part.transition, d) })} format={(v) => `${v} s`} />
              <Slider label="Delay" value={part.delay} min={0} max={1} step={0.02} onChange={(delay) => patch({ delay })} format={(v) => `${v} s`} />
              {box && (() => {
                const presets = [0, 1, 2].flatMap((row) => [0, 1, 2].map((col) => ({ row, col, point: anchorPoint(box, col, row) })));
                const onPreset = presets.some(({ point }) => Math.abs(point.x - part.origin.x) < 0.06 && Math.abs(point.y - part.origin.y) < 0.06);
                // Cell centres sit at 1/6, 1/2 and 5/6 of the pad, so a free pivot is drawn on the same scale as the presets.
                const at = (value: number, min: number, size: number) => `${(1 / 6 + Math.min(1, Math.max(0, size ? (value - min) / size : 0.5)) * (2 / 3)) * 100}%`;
                return (
                  <div className="pt-1">
                    <Heading aside={<span className="font-mono tabular-nums">x {part.origin.x} · y {part.origin.y}</span>}>Pivot</Heading>
                    <div role="radiogroup" aria-label="Pivot" className="relative grid aspect-square w-full grid-cols-3 grid-rows-3 gap-1 rounded-xl bg-track p-1.5">
                      {presets.map(({ row, col, point }) => {
                        const active = Math.abs(point.x - part.origin.x) < 0.06 && Math.abs(point.y - part.origin.y) < 0.06;
                        const name = `${["Top", "Middle", "Bottom"][row]} ${["left", "centre", "right"][col]}`.replace("Middle centre", "Centre");
                        return (
                          <button key={`${col}-${row}`} type="button" role="radio" aria-checked={active} aria-label={name} title={name} onClick={() => patch({ origin: point })}
                            className={cn("group flex items-center justify-center rounded-lg transition-colors duration-150", ring, active ? "bg-app shadow-thumb" : "hover:bg-app/60")}>
                            <span className={cn("rounded-full transition-all duration-150", active ? "h-3 w-3 bg-accent" : "h-1.5 w-1.5 bg-fg-subtle group-hover:h-2 group-hover:w-2 group-hover:bg-fg-muted")} />
                          </button>
                        );
                      })}
                      {!onPreset && (
                        <motion.span aria-hidden className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-2 ring-app"
                          initial={false} animate={{ left: at(part.origin.x, box.minX, box.w), top: at(part.origin.y, box.minY, box.h) }} transition={glide} />
                      )}
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-fg-muted">{studio ? "Snap to an edge, or drag the dot on the stage while customizing." : "Snap to an edge of the part."}</p>
                  </div>
                );
              })()}
            </>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
