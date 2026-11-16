"use client";

import { Icon as BrandIcon } from "@/components/ui/brand-icons";

/*
 * Explorations 6–10: one screen, modular panels. Every layout is assembled from the same
 * surfaces and function modules in ./modules, wired to the same Gallery state, so switching
 * layouts keeps your search, style, category and selection.
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  Check,
  ChevronDown,
  Code2,
  Copy,
  CornerDownLeft,
  Eye,
  Layers,
  LayoutDashboard,
  Minus,
  Palette,
  Pause,
  PencilLine,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Wand2,
  X,
} from "@/components/ui/brand-icons";
import { cn } from "@/lib/utils/cn";
import { IconCard } from "./IconCard";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Controls";
import { CategoryChips, Glyph, GridSkeleton, NoResults, ResultCount, TriggerSwitch, specSummary, useCopyComponent, useStepKeys } from "./parts";
import {
  AppearanceModule,
  CategoryNav,
  colorStyle,
  Eyebrow,
  ExportModule,
  Field,
  IconList,
  MotionModule,
  Panel,
  PanelBody,
  PanelFooter,
  PanelHeader,
  SearchModule,
  Section,
  Shell,
  Stage,
  StyleToggle,
  Toolbar,
  ToolbarDivider,
  ToolButton,
  useAppearance,
  type Appearance,
} from "./modules";
import type { Gallery, TriggerFilter } from "@/components/gallery/useGallery";
import type { IconMetadata } from "@/lib/types";
import { RECIPES } from "@/lib/motion/recipes";

type LayoutProps = { g: Gallery; searchRef: React.RefObject<HTMLInputElement> };

function PauseToggle({ g, compact = false }: { g: Gallery; compact?: boolean }) {
  return (
    <Button
      variant="ghost"
      size="sm"
      iconOnly={compact}
      onClick={() => g.setPaused(!g.paused)}
      aria-pressed={g.paused}
      aria-label={g.paused ? "Resume previews" : "Pause previews"}
    >
      {g.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
      {!compact && (g.paused ? "Resume" : "Pause")}
    </Button>
  );
}

/* ================================================================ 6 · Workspace
 * Three docked panes, like a chat app with an app panel: library → results → selected icon.
 * Each pane is one job; the right pane switches between Preview, Motion and Code.
 */
export function WorkspaceLayout({ g, searchRef }: LayoutProps) {
  useStepKeys(g);
  const icon = g.selected;
  const [tab, setTab] = useState<"preview" | "motion" | "code">("preview");
  const [part, setPart] = useState<string | null>(null);

  return (
    <Shell className="grid gap-3 p-3 pb-24 lg:grid-cols-[240px_minmax(300px,380px)_minmax(0,1fr)]">
      <Panel as="nav" aria-label="Library" className="max-h-[60vh] lg:max-h-none">
        <PanelHeader title="Library" icon={Layers}>
          <SearchModule g={g} searchRef={searchRef} />
          <StyleToggle g={g} className="w-full" />
        </PanelHeader>
        <PanelBody className="p-2">
          <CategoryNav g={g} dense />
        </PanelBody>
        <PanelFooter className="justify-between">
          <ResultCount g={g} className="text-xs" />
          <PauseToggle g={g} compact />
        </PanelFooter>
      </Panel>

      <Panel className="max-h-[60vh] lg:max-h-none">
        <PanelHeader title={g.category === "All" ? "All icons" : g.category} actions={<span className="font-mono text-xs tabular-nums text-fg-subtle">{g.filtered.length}</span>}>
          <TriggerSwitch g={g} className="w-full" />
        </PanelHeader>
        <PanelBody>
          <IconList g={g} trailing={(i) => <span className="shrink-0 text-xs text-fg-subtle">{specSummary(g.motion[i.id]?.[g.variant])}</span>} />
        </PanelBody>
        <PanelFooter className="justify-center text-xs text-fg-subtle">
          <kbd className="font-mono">J</kbd> / <kbd className="font-mono">K</kbd> to step
        </PanelFooter>
      </Panel>

      <Panel>
        <PanelHeader
          title={icon ? icon.name : "Nothing selected"}
          actions={
            <Segmented
              label="Panel view"
              size="sm"
              value={tab}
              onChange={setTab}
              options={[
                { value: "preview", label: "Preview" },
                { value: "motion", label: "Motion" },
                { value: "code", label: "Code" },
              ]}
            />
          }
        />
        <PanelBody>
          {tab === "code" ? (
            <div className="p-4">
              <ExportModule g={g} icon={icon} showCode />
            </div>
          ) : (
            <div className="flex h-full min-h-[420px] flex-col">
              <Stage g={g} icon={icon} size={tab === "motion" ? 120 : 168} highlightPartId={part} className="min-h-[300px] flex-1 border-b border-line" />
              <div className="grid gap-0 sm:grid-cols-2">
                <Section title="Motion" icon={Sparkles} className="sm:border-r sm:border-b-0">
                  <MotionModule g={g} icon={icon} onHoverPart={setPart} />
                </Section>
                <Section title="Details" icon={Eye} className="border-b-0">
                  {icon && (
                    <div className="space-y-1">
                      <Field label="Category">{icon.category}</Field>
                      <Field label="Style">{g.variant}</Field>
                      <Field label="Paths">{icon.variants[g.variant]?.pathCount ?? "—"}</Field>
                    </div>
                  )}
                </Section>
              </div>
            </div>
          )}
        </PanelBody>
        <PanelFooter>
          <ExportModule g={g} icon={icon} className="w-full" />
        </PanelFooter>
      </Panel>
    </Shell>
  );
}

/* ================================================================ 7 · Canvas
 * Design-tool frame: a dotted canvas with floating panels — layers on the left,
 * a tool pill on top, an inspector on the right. The icon sits alone in the middle.
 */
export function CanvasLayout({ g, searchRef }: LayoutProps) {
  useStepKeys(g);
  const icon = g.selected;
  const [zoom, setZoom] = useState(176);
  const [pane, setPane] = useState<"icons" | "categories">("icons");
  const [part, setPart] = useState<string | null>(null);
  const { appearance, set } = useAppearance();
  const { copy, copied, canCopy } = useCopyComponent(icon, g.variant, icon ? g.motion[icon.id] : undefined);

  return (
    <Shell className="canvas-dots flex flex-col gap-3 p-3 pb-24 lg:block lg:overflow-hidden lg:p-0">
      {/* Tool pill */}
      <div className="z-20 flex justify-center lg:absolute lg:inset-x-0 lg:top-4">
        <Toolbar label="Canvas tools" className="flex-wrap justify-center">
          <ToolButton active={g.variant === "Lined"} onClick={() => g.setVariant("Lined")}>Lined</ToolButton>
          <ToolButton active={g.variant === "Filled"} onClick={() => g.setVariant("Filled")}>Filled</ToolButton>
          <ToolbarDivider />
          {(["all", "hover", "click", "loop"] as TriggerFilter[]).map((t) => (
            <ToolButton key={t} active={g.trigger === t} onClick={() => g.setTrigger(t)} className="capitalize">
              {t === "all" ? "Any" : t}
            </ToolButton>
          ))}
          <ToolbarDivider />
          <ToolButton aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(48, z - 32))}>
            <Minus className="h-3.5 w-3.5" />
          </ToolButton>
          <span className="w-12 text-center font-mono text-xs tabular-nums text-fg-muted">{Math.round((zoom / 176) * 100)}%</span>
          <ToolButton aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(320, z + 32))}>
            <Plus className="h-3.5 w-3.5" />
          </ToolButton>
          <ToolbarDivider />
          <ToolButton aria-label={g.paused ? "Resume previews" : "Pause previews"} active={g.paused} onClick={() => g.setPaused(!g.paused)}>
            {g.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </ToolButton>
          <ToolButton onClick={copy} disabled={!canCopy} className="bg-accent text-fg-on-accent hover:bg-accent-hover hover:text-fg-on-accent">
            {copied ? <Check className="h-3.5 w-3.5" /> : <Code2 className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Export"}
          </ToolButton>
        </Toolbar>
      </div>

      {/* Layers */}
      <Panel as="aside" floating aria-label="Icons" className="z-10 max-h-[50vh] lg:absolute lg:bottom-24 lg:left-4 lg:top-4 lg:max-h-none lg:w-[272px]">
        <PanelHeader>
          <Segmented
            label="Layers view"
            size="sm"
            value={pane}
            onChange={setPane}
            options={[
              { value: "icons", label: "Icons" },
              { value: "categories", label: "Categories" },
            ]}
            className="w-full"
          />
          <SearchModule g={g} searchRef={searchRef} />
        </PanelHeader>
        <PanelBody>
          {pane === "icons" ? <IconList g={g} limit={300} /> : <div className="p-2"><CategoryNav g={g} dense /></div>}
        </PanelBody>
        <PanelFooter className="justify-between text-xs text-fg-subtle">
          <ResultCount g={g} className="text-xs" />
        </PanelFooter>
      </Panel>

      {/* Canvas */}
      <div className="relative flex min-h-[360px] items-center justify-center lg:absolute lg:inset-0 lg:px-[300px]">
        <div className="flex flex-col items-center gap-4">
          <div className="rounded-sheet border border-dashed border-line-selected/60 p-6">
            <Stage g={g} icon={icon} size={zoom} appearance={appearance} highlightPartId={part} dots={false} className="min-h-[200px] min-w-[200px] p-12" />
          </div>
          {icon && (
            <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-medium text-fg-on-accent">
              {icon.name} · {zoom}px
            </span>
          )}
        </div>
      </div>

      {/* Inspector */}
      <Panel as="aside" floating aria-label="Inspector" className="z-10 lg:absolute lg:bottom-24 lg:right-4 lg:top-4 lg:w-[300px]">
        <PanelHeader title="Inspector" icon={SlidersHorizontal} />
        <PanelBody>
          <Section title="Selection">
            {icon ? (
              <div className="space-y-1">
                <Field label="Name">{icon.name}</Field>
                <Field label="Category">{icon.category}</Field>
                <Field label="Paths">{icon.variants[g.variant]?.pathCount ?? "—"}</Field>
              </div>
            ) : (
              <p className="text-[13px] text-fg-muted">Pick an icon on the left.</p>
            )}
          </Section>
          <Section title="Motion" icon={Sparkles}>
            <MotionModule g={g} icon={icon} onHoverPart={setPart} />
          </Section>
          <Section title="Appearance" icon={Palette}>
            <AppearanceModule appearance={appearance} set={set} showSize={false} showStroke={g.variant === "Lined"} />
          </Section>
          <Section title="Export" icon={Code2}>
            <ExportModule g={g} icon={icon} />
          </Section>
        </PanelBody>
      </Panel>
    </Shell>
  );
}

/* ================================================================ 8 · Customize
 * Theme-sheet pattern: the whole grid is the preview, a docked sheet on the right restyles it.
 * Pick a color, size and stroke once and every tile (and the exported code) follows.
 */
function CustomTile({
  icon,
  g,
  appearance,
  selected,
  onSelect,
  surface,
}: {
  icon: IconMetadata;
  g: Gallery;
  appearance: Appearance;
  selected: boolean;
  onSelect: () => void;
  surface: "tiles" | "plain";
}) {
  const [hover, setHover] = useState(false);
  return (
    <button
      type="button"
      onClick={onSelect}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      aria-pressed={selected}
      title={icon.name}
      className={cn(
        "group flex aspect-square flex-col items-center justify-center gap-2 rounded-tile border p-2 transition-colors duration-150 [content-visibility:auto]",
        "focus-visible:outline-none focus-visible:ring-2",
        selected ? "border-line-selected bg-accent-subtle" : surface === "tiles" ? "border-line bg-tile hover:border-line-hover" : "border-transparent hover:border-line"
      )}
    >
      <span className="flex flex-1 items-center justify-center text-fg" style={colorStyle(appearance.color)}>
        <Glyph
          icon={icon}
          variant={g.variant}
          motion={g.motion[icon.id]}
          size={appearance.size}
          strokeWidth={g.variant === "Lined" ? appearance.stroke : undefined}
          play={hover}
          paused={g.paused}
        />
      </span>
      <span className="w-full truncate text-center text-[11px] text-fg-muted group-hover:text-fg">{icon.name}</span>
    </button>
  );
}

export function CustomizeLayout({ g, searchRef }: LayoutProps) {
  const icon = g.selected;
  const { appearance, set, reset } = useAppearance();
  const [tab, setTab] = useState<"appearance" | "export">("appearance");
  const [surface, setSurface] = useState<"tiles" | "plain">("tiles");
  const { copy, copied, canCopy } = useCopyComponent(icon, g.variant, icon ? g.motion[icon.id] : undefined);
  const min = Math.max(88, appearance.size + 48);

  return (
    <Shell className="grid gap-3 p-3 pb-24 lg:grid-cols-[minmax(0,1fr)_360px]">
      <Panel className="min-h-[60vh]">
        <PanelHeader actions={<PauseToggle g={g} />} title={<span className="flex items-center gap-2">Preview <span className="font-mono text-xs font-normal text-fg-subtle">{g.filtered.length} icons</span></span>}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SearchModule g={g} searchRef={searchRef} className="sm:w-72" />
            <div className="min-w-0 flex-1">
              <CategoryChips g={g} />
            </div>
          </div>
        </PanelHeader>
        <PanelBody className={cn("p-3", surface === "plain" && "bg-app")}>
          {g.loading ? (
            <GridSkeleton count={24} className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2" />
          ) : g.filtered.length === 0 ? (
            <NoResults g={g} />
          ) : (
            <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))` }}>
              {g.filtered.map((i) => (
                <CustomTile key={i.id} icon={i} g={g} appearance={appearance} surface={surface} selected={i.id === icon?.id} onSelect={() => g.setSelectedId(i.id)} />
              ))}
            </div>
          )}
        </PanelBody>
      </Panel>

      <Panel as="aside" floating aria-label="Theme" className="lg:max-h-none">
        <PanelHeader title="Theme" icon={Palette}>
          <Segmented
            label="Sheet view"
            value={tab}
            onChange={setTab}
            options={[
              { value: "appearance", label: "Appearance" },
              { value: "export", label: "Export" },
            ]}
            className="w-full"
          />
        </PanelHeader>
        <PanelBody>
          {tab === "appearance" ? (
            <>
              <Section title="Style" icon={Layers}>
                <StyleToggle g={g} className="w-full" />
              </Section>
              <Section title="Appearance" icon={Palette}>
                <AppearanceModule appearance={appearance} set={set} showStroke={g.variant === "Lined"} />
              </Section>
              <Section title="Surface" icon={LayoutDashboard}>
                <Segmented
                  label="Tile surface"
                  size="sm"
                  value={surface}
                  onChange={setSurface}
                  options={[
                    { value: "tiles", label: "Tiles" },
                    { value: "plain", label: "Plain" },
                  ]}
                  className="w-full"
                />
              </Section>
              <Section title="Motion" icon={Sparkles}>
                <TriggerSwitch g={g} className="w-full" />
              </Section>
            </>
          ) : (
            <>
              <Stage g={g} icon={icon} size={Math.max(72, appearance.size * 2)} appearance={appearance} className="h-56 border-b border-line" />
              <Section title={icon?.name ?? "Selected icon"} icon={Code2}>
                <ExportModule g={g} icon={icon} showCode appearance={appearance} />
              </Section>
            </>
          )}
        </PanelBody>
        <PanelFooter>
          <Button variant="primary" className="flex-1" onClick={copy} disabled={!canCopy}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied" : icon ? `Copy ${icon.name}` : "Copy component"}
          </Button>
          <Button variant="secondary" onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        </PanelFooter>
      </Panel>
    </Shell>
  );
}

/* ================================================================ 9 · Guided
 * Agent pattern: a short conversation narrows the library. A question card with a step
 * counter docks at the bottom; answers become filters, then the matches appear.
 */
type Choice = { value: string; label: string; hint?: string };

const LETTERS = "ABCDEFGH";

export function GuidedLayout({ g, searchRef }: LayoutProps) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [active, setActive] = useState(0);
  const [own, setOwn] = useState("");

  const questions = useMemo(() => {
    const cats = g.categories
      .filter((c) => c.name !== "All")
      .sort((a, b) => b.count - a.count)
      .slice(0, 6)
      .map((c) => ({ value: c.name, label: c.name, hint: `${c.count} icons` }));
    return [
      { key: "category", title: "What will the icon be for?", choices: [...cats, { value: "All", label: "Anything", hint: "Search the whole library" }] },
      {
        key: "style",
        title: "Which style fits your UI?",
        choices: [
          { value: "Lined", label: "Lined", hint: "Strokes, light and technical" },
          { value: "Filled", label: "Filled", hint: "Solid shapes, bolder at small sizes" },
        ],
      },
      {
        key: "trigger",
        title: "When should it move?",
        choices: [
          { value: "hover", label: "On hover", hint: "Plays as the pointer enters" },
          { value: "click", label: "On click", hint: "Plays on press" },
          { value: "loop", label: "Always", hint: "Loops, for status and loaders" },
          { value: "all", label: "Doesn't matter", hint: "Show every trigger" },
        ],
      },
    ] as { key: string; title: string; choices: Choice[] }[];
  }, [g.categories]);

  const done = step >= questions.length;
  const q = questions[Math.min(step, questions.length - 1)];

  const apply = (idx: number, value: string) => {
    if (idx === 0) g.setCategory(value);
    if (idx === 1) g.setVariant(value as "Lined" | "Filled");
    if (idx === 2) g.setTrigger(value as TriggerFilter);
  };

  const answer = (value: string) => {
    apply(step, value);
    setAnswers((a) => [...a.slice(0, step), value]);
    setStep((s) => s + 1);
    setActive(0);
  };

  const decide = () => answer(q.choices[Math.floor(Math.random() * q.choices.length)].value);

  const restart = () => {
    setStep(0);
    setAnswers([]);
    setActive(0);
    g.reset();
  };

  // ↑/↓ to move, Enter to answer, A–H to pick, ⌘↵ to decide. Not while typing.
  useEffect(() => {
    if (done) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [role=combobox], [role=listbox], [contenteditable]")) return;
      // A focused button already handles Enter as a click.
      if (e.key === "Enter" && target?.closest("button, a")) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const n = q.choices.length;
        setActive((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + n) % n);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (e.metaKey || e.ctrlKey) decide();
        else answer(q.choices[active].value);
      } else if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        const i = LETTERS.indexOf(e.key.toUpperCase());
        if (i >= 0 && i < q.choices.length) answer(q.choices[i].value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const label = (i: number) => questions[i].choices.find((c) => c.value === answers[i])?.label ?? answers[i];

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem-1px)] w-full max-w-3xl flex-col px-4 pb-24 pt-8 sm:px-6">
      <div className="flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-lg font-semibold text-fg">
          <Wand2 className="h-4 w-4 text-fg-accent" />
          Find an icon
        </h1>
        {(step > 0 || g.query) && (
          <Button variant="ghost" size="sm" onClick={restart}>
            <RotateCcw className="h-3.5 w-3.5" />
            Start over
          </Button>
        )}
      </div>

      {/* Thread */}
      <div className="mt-6 flex-1 space-y-5">
        <p className="max-w-xl text-[15px] leading-relaxed text-fg">
          I’ll narrow {g.icons.length ? g.icons.length.toLocaleString() : "the"} icons down with three quick questions. Answer, or let me decide.
        </p>
        {answers.map((a, i) => (
          <React.Fragment key={i}>
            <p className="text-[13px] text-fg-muted">{questions[i].title}</p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setStep(i);
                  setAnswers((x) => x.slice(0, i));
                }}
                title="Change this answer"
                className="group flex items-center gap-2 rounded-full border border-line bg-raised px-4 py-2 text-sm text-fg shadow-xs hover:border-line-hover"
              >
                {label(i)}
                <PencilLine className="h-3.5 w-3.5 text-fg-subtle opacity-0 transition-opacity group-hover:opacity-100" />
              </button>
            </div>
          </React.Fragment>
        ))}

        {done && (
          <div className="space-y-4">
            <p className="text-[15px] leading-relaxed text-fg">
              {g.filtered.length === 0
                ? "Nothing matches all three. Change an answer above, or start over."
                : `Here ${g.filtered.length === 1 ? "is 1 icon" : `are ${g.filtered.length.toLocaleString()} icons`} that fit. Hover to preview, click to tune.`}
            </p>
            {g.filtered.length > 0 && (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-2">
                {g.filtered.slice(0, 24).map((i) => (
                  <IconCard key={i.id} icon={i} motion={g.motion[i.id]} activeVariant={g.variant} isGlobalStopped={g.paused} compact />
                ))}
              </div>
            )}
            {g.filtered.length > 24 && <ResultCount g={g} />}
          </div>
        )}
      </div>

      {/* Question card */}
      {!done && (
        <div className="sticky bottom-24 mt-8 rounded-sheet border border-line-selected/40 bg-raised p-3 shadow-raised">
          <div className="flex items-center justify-between px-2 py-1">
            <h2 className="text-[15px] font-semibold text-fg">{q.title}</h2>
            <div className="flex items-center gap-1 text-xs text-fg-muted">
              <Button variant="ghost" size="sm" iconOnly aria-label="Previous question" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
                <ArrowLeft className="h-3.5 w-3.5" />
              </Button>
              <span className="font-mono tabular-nums">
                {step + 1} of {questions.length}
              </span>
              <Button
                variant="ghost"
                size="sm"
                iconOnly
                aria-label="Next question"
                disabled={step >= answers.length}
                onClick={() => setStep((s) => Math.min(answers.length, s + 1))}
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <ul className="mt-1 space-y-1" role="listbox" aria-label={q.title}>
            {q.choices.map((c, i) => (
              <li key={c.value} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => answer(c.value)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors duration-100",
                    i === active ? "bg-accent-subtle" : "hover:bg-tile"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs",
                      i === active ? "bg-accent text-fg-on-accent" : "bg-track text-fg-muted"
                    )}
                  >
                    {LETTERS[i]}
                  </span>
                  <span className={cn("text-sm", i === active ? "font-medium text-fg-accent" : "text-fg")}>{c.label}</span>
                  {c.hint && <span className="ml-auto truncate text-xs text-fg-subtle">{c.hint}</span>}
                </button>
              </li>
            ))}
          </ul>

          <form
            className="mt-1 flex items-center gap-3 border-t border-line px-2 pt-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!own.trim()) return;
              g.setQuery(own.trim());
              setOwn("");
              setStep(questions.length);
            }}
          >
            <PencilLine className="h-4 w-4 shrink-0 text-fg-subtle" />
            <input
              ref={searchRef}
              value={own}
              onChange={(e) => setOwn(e.target.value)}
              placeholder="Or type what you need, e.g. “upload”"
              aria-label="Describe the icon you need"
              className="h-9 flex-1 bg-transparent text-sm text-fg placeholder:text-fg-subtle focus:outline-none"
            />
          </form>

          <div className="mt-2 flex items-center justify-between gap-3 px-2 pb-1">
            <span className="hidden text-xs text-fg-subtle sm:inline">↑↓ to move · A–{LETTERS[q.choices.length - 1]} to pick · ↵ to continue</span>
            <div className="ml-auto flex gap-2">
              <Button variant="secondary" size="sm" onClick={decide}>
                <Shuffle className="h-3.5 w-3.5" />
                Decide for me
              </Button>
              <Button variant="primary" size="sm" onClick={() => answer(q.choices[active].value)}>
                Next
                <CornerDownLeft className="h-3.5 w-3.5 opacity-80" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ================================================================ 10 · Board
 * Widget board: every function is a module you can show or hide ("Manage modules").
 * The bento grid reflows around what's on; your set is remembered in this browser.
 */
const MODULES = [
  { id: "filters", label: "Search & filters" },
  { id: "featured", label: "Featured" },
  { id: "inspector", label: "Inspector" },
  { id: "categories", label: "Categories" },
  { id: "mix", label: "Motion mix" },
  { id: "icons", label: "Icons" },
] as const;
type ModuleId = (typeof MODULES)[number]["id"];
const BOARD_KEY = "livecons-board-modules";

function useBoardModules() {
  const [on, setOn] = useState<ModuleId[]>(MODULES.map((m) => m.id));
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(BOARD_KEY) ?? "null");
      if (Array.isArray(saved)) setOn(saved.filter((id) => MODULES.some((m) => m.id === id)));
    } catch {
      /* storage unavailable */
    }
  }, []);
  const toggle = (id: ModuleId) =>
    setOn((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(BOARD_KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  return { on, toggle, has: (id: ModuleId) => on.includes(id) };
}

function BarList({ rows, onPick, active }: { rows: { label: string; count: number }[]; onPick?: (l: string) => void; active?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className="space-y-1">
      {rows.map((r) => (
        <li key={r.label}>
          <button
            type="button"
            disabled={!onPick}
            onClick={() => onPick?.(r.label)}
            aria-current={active === r.label ? "true" : undefined}
            className={cn(
              "group relative flex h-8 w-full items-center justify-between overflow-hidden rounded-md px-2.5 text-[13px] disabled:cursor-default",
              active === r.label ? "text-fg-accent" : "text-fg"
            )}
          >
            <span
              aria-hidden
              className={cn("absolute inset-y-0 left-0 rounded-md transition-[width] duration-300", active === r.label ? "bg-accent-subtle" : "bg-track group-enabled:group-hover:bg-tile-hover")}
              style={{ width: `${Math.max(4, (r.count / max) * 100)}%` }}
            />
            <span className="relative truncate">{r.label}</span>
            <span className="relative font-mono text-xs tabular-nums text-fg-muted">{r.count}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function BoardLayout({ g, searchRef }: LayoutProps) {
  const { on, toggle, has } = useBoardModules();
  const [manage, setManage] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const manageRef = useRef<HTMLDivElement>(null);
  const icon = g.selected;

  useEffect(() => {
    if (!manage) return;
    const close = (e: MouseEvent) => {
      if (!manageRef.current?.contains(e.target as Node)) setManage(false);
    };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [manage]);

  const mix = useMemo(() => {
    const counts = new Map<string, number>();
    for (const i of g.filtered) {
      const spec = g.motion[i.id]?.[g.variant];
      const main = spec?.parts.find((p) => p.recipe !== "none");
      const label = main ? RECIPES[main.recipe].label : "Still";
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    return [...counts.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count).slice(0, 8);
  }, [g.filtered, g.motion, g.variant]);

  const shuffle = () => {
    if (g.filtered.length) g.setSelectedId(g.filtered[Math.floor(Math.random() * g.filtered.length)].id);
  };

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-fg">
            <LayoutDashboard className="h-5 w-5 text-fg-muted" />
            Board
          </h1>
          <p className="mt-1 text-sm text-fg-muted">
            {on.length} of {MODULES.length} modules on. Everything reads the same filters.
          </p>
        </div>
        <div className="relative" ref={manageRef}>
          <Button variant="secondary" onClick={() => setManage((m) => !m)} aria-expanded={manage}>
            <Boxes className="h-4 w-4" />
            Manage modules
            <BrandIcon.chevronDown className={cn("h-3.5 w-3.5 transition-transform", manage && "rotate-180")} />
          </Button>
          {manage && (
            <div className="absolute right-0 top-12 z-30 lc-menu-surface w-60 p-1.5">
              {MODULES.map((m) => {
                const checked = has(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={checked}
                    onClick={() => toggle(m.id)}
                    className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm text-fg hover:bg-track"
                  >
                    <span className={cn("flex h-4 w-4 items-center justify-center rounded border", checked ? "border-accent bg-accent text-fg-on-accent" : "border-line-control")}>
                      {checked && <BrandIcon.check className="h-3 w-3" />}
                    </span>
                    {m.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {on.length === 0 && (
        <div className="mt-10 rounded-panel border border-dashed border-line p-10 text-center text-sm text-fg-muted">
          Every module is off. Turn some back on from “Manage modules”.
        </div>
      )}

      <div className="mt-5 grid grid-flow-row-dense grid-cols-1 gap-3 lg:grid-cols-12">
        {has("filters") && (
          <Panel className="lg:col-span-12">
            <PanelHeader title="Search & filters" actions={<ModuleClose onClose={() => toggle("filters")} />} className="border-b-0 pb-0" />
            <div className="flex flex-col gap-3 p-4 pt-3">
              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <SearchModule g={g} searchRef={searchRef} className="md:flex-1" />
                <StyleToggle g={g} />
                <TriggerSwitch g={g} />
                <PauseToggle g={g} />
              </div>
              <CategoryChips g={g} />
            </div>
          </Panel>
        )}

        {has("featured") && (
          <Panel className="lg:col-span-5">
            <PanelHeader
              title="Featured"
              icon={Sparkles}
              actions={
                <>
                  <Button variant="ghost" size="sm" iconOnly aria-label="Shuffle" onClick={shuffle}>
                    <Shuffle className="h-3.5 w-3.5" />
                  </Button>
                  <ModuleClose onClose={() => toggle("featured")} />
                </>
              }
            />
            <Stage g={g} icon={icon} size={152} className="h-72" />
            <PanelFooter className="justify-between">
              <span className="truncate text-sm font-medium text-fg">{icon?.name ?? "—"}</span>
              <span className="text-xs text-fg-muted">{specSummary(icon ? g.motion[icon.id]?.[g.variant] : null)}</span>
            </PanelFooter>
          </Panel>
        )}

        {has("inspector") && (
          <Panel className="lg:col-span-3">
            <PanelHeader title="Inspector" icon={SlidersHorizontal} actions={<ModuleClose onClose={() => toggle("inspector")} />} />
            <PanelBody className="p-4">
              <MotionModule g={g} icon={icon} />
            </PanelBody>
            <PanelFooter>
              <ExportModule g={g} icon={icon} className="w-full" />
            </PanelFooter>
          </Panel>
        )}

        {has("mix") && (
          <Panel className="lg:col-span-4">
            <PanelHeader title="Motion mix" icon={Sparkles} actions={<ModuleClose onClose={() => toggle("mix")} />} />
            <PanelBody className="p-3">
              <Eyebrow>Main motion · current filters</Eyebrow>
              <BarList rows={mix} />
            </PanelBody>
          </Panel>
        )}

        {has("categories") && (
          <Panel className="lg:col-span-4 lg:row-span-2">
            <PanelHeader title="Categories" icon={Layers} actions={<ModuleClose onClose={() => toggle("categories")} />} />
            <PanelBody className="max-h-[560px] p-3">
              <BarList
                rows={g.categories.filter((c) => c.name !== "All").map((c) => ({ label: c.name, count: c.count }))}
                active={g.category}
                onPick={(name) => g.setCategory(g.category === name ? "All" : name)}
              />
            </PanelBody>
          </Panel>
        )}

        {has("icons") && (
          <Panel className={cn(has("categories") ? "lg:col-span-8" : "lg:col-span-12")}>
            <PanelHeader
              title={g.category === "All" ? "Icons" : g.category}
              actions={
                <>
                  <ResultCount g={g} className="mr-2 text-xs" />
                  <ModuleClose onClose={() => toggle("icons")} />
                </>
              }
            />
            <div className="p-3">
              {g.loading ? (
                <GridSkeleton count={16} className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-2" />
              ) : g.filtered.length === 0 ? (
                <NoResults g={g} />
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-2">
                  {(showAll ? g.filtered : g.filtered.slice(0, 40)).map((i) => (
                    <IconCard
                      key={i.id}
                      icon={i}
                      motion={g.motion[i.id]}
                      activeVariant={g.variant}
                      isGlobalStopped={g.paused}
                      compact
                      selected={icon?.id === i.id}
                      onSelect={() => g.setSelectedId(i.id)}
                    />
                  ))}
                </div>
              )}
            </div>
            {g.filtered.length > 40 && (
              <PanelFooter className="justify-center">
                <Button variant="ghost" size="sm" onClick={() => setShowAll((s) => !s)}>
                  {showAll ? "Show fewer" : `Show all ${g.filtered.length.toLocaleString()}`}
                </Button>
              </PanelFooter>
            )}
          </Panel>
        )}
      </div>
    </div>
  );
}

function ModuleClose({ onClose }: { onClose: () => void }) {
  return (
    <Button variant="ghost" size="sm" iconOnly aria-label="Hide module" onClick={onClose}>
      <X className="h-3.5 w-3.5" />
    </Button>
  );
}
