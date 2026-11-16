"use client";

import { Select } from "@/components/ui/Dropdown";
import { Icon as BrandIcon } from "@/components/ui/brand-icons";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownToLine, Bookmark, Check, ChevronDown,
  ChevronRight, Code2, Copy, Grid2X2, Layers2,
  LayoutGrid, MousePointer2, Palette, PanelLeft, PanelRight, Pause,
  Play, RotateCcw, Search, SearchX, Settings2, Shapes, Sparkles, X,
  type IconType, BriefcaseBusiness, CloudSun, CreditCard, Monitor, MessageCircle,
  Navigation, ShoppingBag, UserRound, Image as ImageIcon, Music2,
} from "@/components/ui/brand-icons";
import { cn } from "@/lib/utils/cn";
import type { MotionPart, MotionSpec, RecipeId } from "@/lib/motion/types";
import { RECIPES } from "@/lib/motion/recipes";
import { generateSpecComponent } from "@/lib/codegen/spec";
import { generateStaticSvg } from "@/lib/codegen/svg";
import { COLORS } from "../v4-modular-layouts/modules";
import type { Gallery, TriggerFilter } from "@/components/gallery/useGallery";
import { Button } from "@/components/ui/Button";
import { Slider } from "@/components/ui/Controls";
import { IconPreview } from "./IconPreview";
import { WorkspaceTile } from "./WorkspaceTile";

type Module = "appearance" | "motion" | "code";
type Preferences = { categories: boolean; compact: boolean; inspector: boolean };
const DEFAULT_PREFS: Preferences = { categories: true, compact: false, inspector: true };
const CATEGORY_ICONS: Record<string, IconType> = {
  All: LayoutGrid, Interface: MousePointer2, Devices: Monitor, Finance: CreditCard,
  Communication: MessageCircle, Weather: CloudSun, Navigation, Business: BriefcaseBusiness,
  Shopping: ShoppingBag, Users: UserRound, Media: ImageIcon, Music: Music2,
};


export function IconWorkspace({ g }: { g: Gallery }) {
  const searchRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDetailsElement>(null);
  const inspectorRef = useRef<HTMLElement>(null);
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [module, setModule] = useState<Module>("appearance");
  const [mobileInspector, setMobileInspector] = useState(false);
  const [limit, setLimit] = useState(72);
  const [size, setSize] = useState(24);
  const [stroke, setStroke] = useState(1.5);
  const [color, setColor] = useState("currentColor");
  const [format, setFormat] = useState<"react" | "svg">("react");
  const [edits, setEdits] = useState<Record<string, MotionSpec>>({});
  const [highlight, setHighlight] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const copyTimer = useRef<ReturnType<typeof setTimeout>>();
  const filtered = useMemo(() => savedOnly ? g.filtered.filter((i) => saved.includes(i.id)) : g.filtered, [g.filtered, savedOnly, saved]);
  const icon = filtered.find((i) => i.id === g.selected?.id) ?? filtered[0] ?? null;
  const editKey = icon ? `${icon.id}/${g.variant}` : "";
  const originalSpec = icon ? g.motion[icon.id]?.[g.variant] ?? null : null;
  const spec = edits[editKey] ?? originalSpec;
  const tileGallery = { ...g, selected: icon };
  const code = useMemo(() => {
    if (!icon) return "";
    if (format === "svg") return generateStaticSvg(icon, g.variant, size, stroke, color);
    if (!spec) return "";
    return generateSpecComponent(icon, g.variant, spec, { size, strokeWidth: g.variant === "Lined" ? stroke : undefined, color });
  }, [icon, g.variant, spec, size, stroke, color, format]);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("livecons.workspace.v1") || "null");
      if (stored) {
        setPrefs({ categories: typeof stored.categories === "boolean" ? stored.categories : true, compact: stored.compact === true, inspector: typeof stored.inspector === "boolean" ? stored.inspector : true });
      }
      const storedSaved = JSON.parse(localStorage.getItem("livecons.saved.v1") || "[]");
      if (Array.isArray(storedSaved)) setSaved(storedSaved.filter((id) => typeof id === "string"));
    } catch { /* Defaults remain available when browser storage is unavailable. */ }
    setReady(true);
    return () => clearTimeout(copyTimer.current);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem("livecons.workspace.v1", JSON.stringify(prefs));
      localStorage.setItem("livecons.saved.v1", JSON.stringify(saved));
    } catch { /* A storage restriction must not block the workspace. */ }
  }, [prefs, saved, ready]);
  useEffect(() => {
    setLimit(72);
    gridRef.current?.scrollTo({ top: 0 });
  }, [g.query, g.category, g.variant, g.trigger, savedOnly]);
  useEffect(() => {
    gridRef.current?.querySelector('[aria-label^="Select "][aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
  }, [icon?.id, limit]);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeMobile = () => { if (desktop.matches) setMobileInspector(false); };
    desktop.addEventListener("change", closeMobile);
    return () => desktop.removeEventListener("change", closeMobile);
  }, []);
  useEffect(() => { setCopied(false); setCopyError(""); setHighlight(null); clearTimeout(copyTimer.current); }, [code]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const typing = target.closest("input, textarea, select, [role=combobox], [role=listbox], [contenteditable]");
      if (((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") || (event.key === "/" && !typing)) {
        event.preventDefault();
        if (!mobileInspector) searchRef.current?.focus();
        return;
      }
      if (event.key === "Escape") { setMobileInspector(false); settingsRef.current?.removeAttribute("open"); return; }
      if (typing || event.metaKey || event.ctrlKey || event.altKey || target.closest("button, a, summary")) return;
      if ((event.key === "j" || event.key === "k") && filtered.length) {
        event.preventDefault();
        const index = filtered.findIndex((i) => i.id === icon?.id);
        const next = (index + (event.key === "j" ? 1 : -1) + filtered.length) % filtered.length;
        g.setSelectedId(filtered[next].id);
        setLimit((n) => Math.max(n, next + 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [filtered, icon, g.setSelectedId, mobileInspector]);
  useEffect(() => {
    if (!mobileInspector) return;
    const previous = document.activeElement as HTMLElement | null;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    inspectorRef.current?.querySelector<HTMLButtonElement>(".close-inspector")?.focus();
    const trap = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const controls = Array.from(inspectorRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input, select, a[href], summary, [tabindex="0"]') ?? []).filter((el) => el.getClientRects().length);
      const first = controls[0]; const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", trap);
    return () => { document.body.style.overflow = before; document.removeEventListener("keydown", trap); previous?.focus(); };
  }, [mobileInspector]);

  const toggleSaved = (id: string) => setSaved((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id]);
  const openModule = (next: Module) => {
    setModule(next); setPrefs((p) => ({ ...p, inspector: true }));
    if (window.matchMedia("(max-width: 1023px)").matches) setMobileInspector(true);
  };
  const selectIcon = (id: string) => {
    g.setSelectedId(id); setPrefs((p) => ({ ...p, inspector: true }));
    if (window.matchMedia("(max-width: 1023px)").matches) setMobileInspector(true);
  };
  const updateSpec = (patch: Partial<MotionSpec>) => {
    if (spec) setEdits((all) => ({ ...all, [editKey]: { ...spec, ...patch, status: "custom" } }));
  };
  const updatePart = (id: string, recipe: RecipeId) => {
    if (!spec) return;
    const definition = RECIPES[recipe];
    updateSpec({ parts: spec.parts.map((part): MotionPart => part.id === id ? { ...part, recipe, params: Object.fromEntries(Object.entries(definition.params).map(([key, p]) => [key, p.default])), transition: definition.defaultTransition } : part) });
  };
  const copy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true); setCopyError("");
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch { setCopyError("Clipboard unavailable. Download the file or copy from the Code module."); }
  };
  const download = () => {
    if (!icon || !code) return;
    const url = URL.createObjectURL(new Blob([code], { type: format === "svg" ? "image/svg+xml" : "text/plain" }));
    const link = document.createElement("a");
    link.href = url; link.download = `${icon.name.replace(/[^a-zA-Z0-9]/g, "")}${g.variant}Icon.${format === "svg" ? "svg" : "tsx"}`;
    link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const clearFilters = () => { g.reset(); setSavedOnly(false); };
  const duration = spec?.parts[0]?.transition;
  const currentDuration = duration ? duration.type === "easing" ? duration.duration : duration.visualDuration ?? 0.6 : 0.6;

  return (
    <div className="wv1-icon-workspace flex flex-col">
      <div className="wv1-workspace-intro flex shrink-0 items-center justify-between gap-5 px-5 py-6 lg:px-7">
        <div>
          <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-fg-muted"><span className="h-1.5 w-1.5 rounded-full bg-accent" />YOUR CREATIVE WORKSPACE</div>
          <h1 className="text-[25px] font-semibold leading-tight tracking-[-0.04em] sm:text-[29px]">Small icons. Big personality<span className="text-fg-accent">.</span></h1>
          <p className="mt-1.5 text-[13px] text-fg-muted">Find your icon, make it yours, and bring it to life.</p>
        </div>
        <div className="hidden items-center gap-2 sm:flex" aria-label="Icon workflow">
          {([{ label: "Browse", icon: Search, tab: null }, { label: "Customize", icon: Settings2, tab: "appearance" }, { label: "Export", icon: Code2, tab: "code" }] as const).map((step, index) => (
            <React.Fragment key={step.label}>
              {index > 0 && <ChevronRight size={12} className="text-fg-subtle" />}
              <button type="button" onClick={() => step.tab ? openModule(step.tab) : searchRef.current?.focus()}
                className="flex min-h-10 items-center gap-2 rounded-lg px-2 text-xs text-fg-muted hover:bg-track hover:text-fg focus-visible:outline-none focus-visible:ring-2">
                <span className={cn("flex h-6 w-6 items-center justify-center rounded-full", index === 0 ? "bg-accent-subtle text-fg-accent" : "border border-line")}><step.icon size={12} /></span>{step.label}
              </button>
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className={cn("wv1-workspace-body flex min-h-0 flex-1 border-t border-line", !prefs.inspector && "wv1-inspector-hidden")}>
        {prefs.categories && <aside className="wv1-category-rail hidden w-[202px] shrink-0 flex-col border-r border-line px-3 pb-3 pt-5 xl:flex" aria-label="Library categories">
          <div className="mb-3 flex items-center justify-between px-3"><span className="text-[11px] font-semibold uppercase tracking-[0.09em] text-fg-muted">Library</span><Layers2 size={13} className="text-fg-muted" /></div>
          <button type="button" onClick={() => { clearFilters(); }} aria-pressed={!savedOnly && g.category === "All"}
            className={cn("wv1-category-button", !savedOnly && g.category === "All" && "wv1-category-active")}><LayoutGrid size={15} /><span>All icons</span><span className="wv1-category-count">{g.categories[0]?.count ?? "—"}</span></button>
          <button type="button" onClick={() => { g.reset(); setSavedOnly(true); }} aria-pressed={savedOnly} className={cn("wv1-category-button", savedOnly && "wv1-category-active")}><Bookmark size={15} /><span>Saved icons</span><span className="wv1-category-count">{saved.length}</span></button>
          <div className="mb-2 mt-6 px-3 text-[11px] font-medium uppercase tracking-[0.09em] text-fg-muted">Categories</div>
          <nav className="min-h-0 flex-1 overflow-y-auto" aria-label="Categories">
            {g.categories.filter((category) => category.name !== "All").map(({ name, count }) => {
              const CategoryIcon = CATEGORY_ICONS[name] ?? Shapes;
              return <button key={name} type="button" onClick={() => { g.setCategory(name); setSavedOnly(false); }} aria-pressed={g.category === name && !savedOnly} className={cn("wv1-category-button", g.category === name && !savedOnly && "wv1-category-active")}><CategoryIcon size={15} /><span className="truncate">{name}</span><span className="wv1-category-count">{count}</span></button>;
            })}
          </nav>
          <div className="mt-5 rounded-xl border border-line bg-tile p-3.5"><div className="mb-2 flex items-center gap-2 text-xs font-medium"><Sparkles size={14} className="text-fg-accent" />Made to move</div><p className="text-xs leading-relaxed text-fg-muted">Hover an icon for a little inspiration. Select it to make it your own.</p></div>
        </aside>}

        <section className="flex min-w-0 flex-1 flex-col bg-tile/50" aria-label="Icon library">
          <div className="flex shrink-0 flex-col gap-4 border-b border-line bg-app px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="relative flex min-w-0 flex-1 items-center">
                <Search size={16} className="pointer-events-none absolute left-3 text-fg-muted" />
                <input ref={searchRef} type="search" aria-label="Search icons" placeholder="Search icons, categories, or a little inspiration…" value={g.query} onChange={(event) => g.setQuery(event.target.value)} className="h-11 w-full rounded-[10px] border border-line-control bg-tile pl-10 pr-14 text-[13px] outline-none placeholder:text-fg-muted focus:border-line-selected focus:ring-2 focus:ring-accent/10" />
                {g.query ? <button type="button" aria-label="Clear search" onClick={() => { g.setQuery(""); searchRef.current?.focus(); }} className="absolute right-0 flex h-11 w-11 items-center justify-center text-fg-muted"><X size={15} /></button> : <kbd className="pointer-events-none absolute right-3 rounded border border-line-control bg-app px-1.5 py-0.5 font-mono text-[10px] text-fg-muted">⌘ K</kbd>}
              </div>
              <details ref={settingsRef} className="wv1-workspace-settings relative">
                <summary aria-label="Workspace setup" className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-[10px] border border-line-control text-fg-muted hover:bg-tile focus-visible:outline-none focus-visible:ring-2"><Settings2 size={17} /></summary>
                <div className="absolute right-0 top-14 z-30 lc-menu-surface w-64 p-3">
                  <p className="px-2 pb-2 pt-1 text-sm font-semibold">Make room for your flow</p>
                  {([{ key: "categories", label: "Category sidebar", Icon: BrandIcon.railToggle }, { key: "inspector", label: "Inspector panel", Icon: PanelRight }, { key: "compact", label: "Compact grid", Icon: BrandIcon.gridCompact }] as const).map(({ key, label, Icon }) => <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-[13px] hover:bg-tile"><Icon size={15} className="text-fg-muted" /><span className="flex-1">{label}</span><input type="checkbox" checked={prefs[key]} onChange={(event) => setPrefs((p) => ({ ...p, [key]: event.target.checked }))} className="h-4 w-4 accent-accent" /></label>)}
                  <p className="px-2 pt-2 text-xs leading-relaxed text-fg-muted">Your setup is remembered on this device.</p>
                </div>
              </details>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex rounded-lg bg-track p-0.5" role="group" aria-label="Icon style">{(["Lined", "Filled"] as const).map((style) => <button key={style} type="button" aria-pressed={g.variant === style} onClick={() => g.setVariant(style)} className={cn("flex h-10 items-center gap-2 rounded-md px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-2", g.variant === style ? "bg-app text-fg shadow-thumb" : "text-fg-muted hover:text-fg")}><Shapes size={13} fill={style === "Filled" ? "currentColor" : "none"} />{style}</button>)}</div>
              <div className="flex items-center gap-2">
                <label className="sr-only" htmlFor="trigger-filter">Filter by motion trigger</label>
                <Select aria-label="Motion trigger" id="trigger-filter" value={g.trigger} onValueChange={(value) => g.setTrigger(value as TriggerFilter)} className="h-10 max-w-[130px] rounded-lg border border-line bg-app px-2 text-xs text-fg-muted focus-visible:outline-none focus-visible:ring-2"><option value="all">Any motion</option><option value="hover">On hover</option><option value="click">On click</option><option value="loop">Looping</option></Select>
                <Button variant="ghost" iconOnly aria-label={g.paused ? "Resume previews" : "Pause previews"} aria-pressed={g.paused} onClick={() => g.setPaused(!g.paused)}>{g.paused ? <Play size={15} /> : <Pause size={15} />}</Button>
                {!prefs.inspector && prefs.categories && <Button variant="secondary" className="hidden xl:inline-flex" iconOnly aria-label="Show inspector" onClick={() => openModule(module)}><PanelRight size={16} /></Button>}
              </div>
            </div>
              <div className={cn("flex items-center gap-2", prefs.categories && "xl:hidden")}>
              <label className="sr-only" htmlFor="wv1-category-filter">Category</label><Select aria-label="Category" id="wv1-category-filter" value={g.category} onValueChange={(value) => { g.setCategory(value); setSavedOnly(false); }} className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-app px-3 text-xs">{g.categories.map(({ name, count }) => <option key={name} value={name}>{name === "All" ? "All categories" : name} · {count}</option>)}</Select>
              <Button variant={savedOnly ? "primary" : "secondary"} iconOnly aria-label="Show saved icons" aria-pressed={savedOnly} onClick={() => setSavedOnly(!savedOnly)}><Bookmark size={15} /></Button>
              <Button variant="secondary" iconOnly aria-label="Open inspector" onClick={() => openModule(module)}><PanelRight size={15} /></Button>
            </div>
          </div>

          <div className="flex h-14 shrink-0 items-center justify-between gap-3 px-5">
            <div className="flex min-w-0 items-baseline gap-2"><h2 className="truncate text-[13px] font-semibold">{savedOnly ? "Saved icons" : g.category === "All" ? "All icons" : g.category}</h2><span className="font-mono text-[11px] tabular-nums text-fg-muted" aria-live="polite">{g.loading ? "Loading…" : filtered.length.toLocaleString()}</span></div>
            <span className="hidden text-[11px] text-fg-muted sm:block">Select to customize <span className="ml-1 text-fg-accent">↗</span></span>
            {(g.query || g.trigger !== "all" || g.category !== "All" || savedOnly) && <button type="button" onClick={clearFilters} className="min-h-10 text-xs text-fg-accent hover:underline">Reset filters</button>}
          </div>
          <div ref={gridRef} className="wv1-workspace-results min-h-0 flex-1 overflow-y-auto px-5 pb-5" aria-busy={g.loading}>
            {g.loading ? <div className="wv1-workspace-grid" aria-label="Loading icons">{Array.from({ length: 24 }, (_, index) => <div key={index} className="wv1-workspace-tile animate-pulse rounded-xl border border-line bg-tile" />)}</div> : g.error ? <div className="wv1-workspace-empty"><CloudSun size={28} /><h3 className="font-semibold text-fg">A little connection hiccup</h3><p>{g.error}</p><Button onClick={g.retry}>Try again</Button></div> : filtered.length === 0 ? <div className="wv1-workspace-empty">{savedOnly ? <Bookmark size={28} /> : <SearchX size={28} />}<h3 className="font-semibold text-fg">{savedOnly ? "A home for your favorites" : "No icons found"}</h3><p>{savedOnly ? "Save icons with the bookmark button to keep them close." : `Try another search or clear your filters${g.query ? ` for “${g.query}”` : ""}.`}</p><Button onClick={clearFilters}>Back to all icons</Button></div> : <>
              <div className={cn("wv1-workspace-grid", prefs.compact && "wv1-workspace-grid-compact")}>
                {filtered.slice(0, limit).map((item) => <WorkspaceTile key={item.id} icon={item} g={tileGallery} onSelect={() => selectIcon(item.id)} saved={saved.includes(item.id)} onSave={() => toggleSaved(item.id)} />)}
              </div>
              {filtered.length > limit && <div className="flex justify-center pt-5"><Button onClick={() => setLimit((n) => n + 72)}>Show more icons<ChevronDown size={14} /></Button></div>}
            </>}
          </div>
          <div className="flex h-10 shrink-0 items-center justify-between border-t border-line bg-app px-5 text-[10px] text-fg-muted"><span>{g.loading ? "Getting things ready" : `${Math.min(limit, filtered.length)} of ${filtered.length.toLocaleString()} icons`}</span><span className="hidden items-center gap-1.5 sm:flex"><kbd className="wv1-shortcut-key">J</kbd><kbd className="wv1-shortcut-key">K</kbd> to explore<span className="mx-2 text-fg-subtle">·</span>Hover to preview</span></div>
        </section>

        {mobileInspector && <button className="inspector-backdrop fixed inset-0 z-40 bg-inverted/30 lg:hidden" aria-label="Close inspector backdrop" onClick={() => setMobileInspector(false)} />}
        {(prefs.inspector || mobileInspector) && <aside ref={inspectorRef} role={mobileInspector ? "dialog" : undefined} aria-modal={mobileInspector || undefined} aria-label="Icon inspector" className={cn("wv1-workspace-inspector min-h-0 w-[344px] shrink-0 flex-col border-l border-line bg-app", mobileInspector ? "wv1-mobile-inspector flex" : "hidden lg:flex")}>
          <div className="flex h-[61px] shrink-0 items-center justify-between border-b border-line px-5"><span className="flex items-center gap-2 text-[13px] font-semibold"><Settings2 size={15} className="text-fg-muted" />Inspector</span><div className="flex items-center gap-1"><span className="rounded-md bg-accent-subtle px-2 py-1 text-[10px] font-medium text-fg-accent">Live preview</span><Button variant="ghost" iconOnly aria-label="Close inspector" className="close-inspector" onClick={() => { setMobileInspector(false); setPrefs((p) => ({ ...p, inspector: false })); }}><X size={14} /></Button></div></div>
          {icon ? <>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <div className="p-5 pb-4">
                <div className="mb-4 flex items-start justify-between gap-2"><div className="min-w-0"><h2 className="truncate text-lg font-semibold tracking-tight">{icon.name}</h2><p className="mt-0.5 text-xs text-fg-muted">{icon.category}<span className="mx-1.5">/</span>{g.variant}</p></div><Button variant="ghost" iconOnly aria-label={`${saved.includes(icon.id) ? "Unsave" : "Save"} selected icon`} aria-pressed={saved.includes(icon.id)} onClick={() => toggleSaved(icon.id)}><Bookmark size={17} className={saved.includes(icon.id) ? "fill-current text-fg-accent" : ""} /></Button></div>
                <IconPreview key={`${icon.id}/${g.variant}`} icon={icon} variant={g.variant} spec={spec} size={size} stroke={stroke} color={color} paused={g.paused} highlight={highlight} />
                <div className="mt-3 flex items-center justify-between text-[10px] text-fg-muted"><span className="flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-accent" />{spec ? spec.trigger === "hover" ? "Hover to bring it to life" : spec.trigger === "click" ? "Click to bring it to life" : spec.trigger === "loop" ? "A little motion, on repeat" : "Plays when mounted" : "Static icon"}</span><span>{icon.variants[g.variant]?.pathCount} paths</span></div>
              </div>
              <div role="tablist" aria-label="Inspector modules" className="flex border-b border-line px-5" onKeyDown={(event) => {
                const ids: Module[] = ["appearance", "motion", "code"];
                const index = ids.indexOf(module);
                const next = event.key === "ArrowRight" ? ids[(index + 1) % 3] : event.key === "ArrowLeft" ? ids[(index + 2) % 3] : event.key === "Home" ? ids[0] : event.key === "End" ? ids[2] : null;
                if (next) { event.preventDefault(); setModule(next); document.getElementById(`tab-${next}`)?.focus(); }
              }}>{([{ id: "appearance", title: "Appearance", Icon: Palette }, { id: "motion", title: "Motion", Icon: Sparkles }, { id: "code", title: "Code", Icon: Code2 }] as const).map(({ id, title, Icon }) => <button key={id} role="tab" type="button" tabIndex={module === id ? 0 : -1} id={`tab-${id}`} aria-controls={`module-${id}`} aria-selected={module === id} onClick={() => setModule(id)} className={cn("-mb-px flex h-11 flex-1 items-center justify-center gap-1.5 border-b-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2", module === id ? "border-accent text-fg-accent" : "border-transparent text-fg-muted hover:text-fg")}><Icon size={13} />{title}</button>)}</div>
              <div role="tabpanel" id={`module-${module}`} aria-labelledby={`tab-${module}`} className="space-y-5 p-5">
                {module === "appearance" && <>
                  <div><div className="wv1-module-label"><span>Icon size</span><span className="font-mono text-[11px] text-fg-muted">px</span></div><div className="flex gap-1.5">{[16, 24, 32, 48, 64].map((value) => <button key={value} type="button" aria-label={`Size ${value} pixels`} aria-pressed={size === value} onClick={() => setSize(value)} className={cn("flex h-10 flex-1 items-center justify-center rounded-lg border font-mono text-xs focus-visible:outline-none focus-visible:ring-2", size === value ? "border-line-selected bg-accent-subtle text-fg-accent" : "border-line-control hover:bg-tile")}>{value}</button>)}</div></div>
                  <div><div className="wv1-module-label"><span>Color</span><span className="font-mono text-[10px] text-fg-muted">{color === "currentColor" ? "Auto" : color.toUpperCase()}</span></div><div className="flex justify-between gap-1" role="group" aria-label="Icon color">{COLORS.map((item) => <button key={item.value} type="button" aria-label={item.label} aria-pressed={color === item.value} onClick={() => setColor(item.value)} className={cn("flex h-10 w-10 items-center justify-center rounded-lg border focus-visible:outline-none focus-visible:ring-2", color === item.value ? "border-line-selected bg-accent-subtle" : "border-transparent hover:bg-tile")}><span className="flex h-6 w-6 items-center justify-center rounded-full border border-line" style={{ background: item.swatch }}>{color === item.value && <Check size={12} className="text-white" />}</span></button>)}</div></div>
                  {g.variant === "Lined" && <Slider label="Stroke weight" value={stroke} min={0.75} max={3} step={0.25} onChange={setStroke} format={(value) => `${value} px`} />}
                  <button type="button" className="flex min-h-10 items-center gap-2 text-xs text-fg-muted hover:text-fg" onClick={() => { setSize(24); setStroke(1.5); setColor("currentColor"); }}><RotateCcw size={12} />Reset appearance</button>
                </>}
                {module === "motion" && (spec ? <>
                  <div><label className="wv1-module-label" htmlFor="motion-trigger">Play animation</label><Select aria-label="Play animation" id="motion-trigger" value={spec.trigger} onValueChange={(value) => updateSpec({ trigger: value as MotionSpec["trigger"] })} className="wv1-module-select"><option value="hover">On hover</option><option value="click">On click</option><option value="loop">On loop</option><option value="mount">On mount</option></Select></div>
                  <Slider label="Duration" value={currentDuration} min={0.1} max={2} step={0.1} format={(value) => `${value.toFixed(1)} s`} onChange={(value) => updateSpec({ parts: spec.parts.map((part) => ({ ...part, transition: part.transition.type === "easing" ? { ...part.transition, duration: value } : { type: "spring", visualDuration: value, bounce: 0 } })) })} />
                  <div><div className="wv1-module-label"><span>Moving parts</span><span className="text-[10px] font-normal text-fg-muted">{spec.parts.length} parts</span></div><div className="space-y-2">{spec.parts.map((part) => <div key={part.id} className="flex items-center gap-2 rounded-lg border border-line bg-tile px-3 py-1" onMouseEnter={() => setHighlight(part.id)} onMouseLeave={() => setHighlight(null)}><span className="min-w-0 flex-1 truncate text-xs" title={part.label}>{part.label}</span><Select aria-label={`${part.label} animation`} value={part.recipe} onValueChange={(value) => updatePart(part.id, value as RecipeId)} className="h-10 max-w-[130px] rounded bg-transparent text-xs text-fg-accent">{Object.values(RECIPES).filter((recipe) => g.variant === "Lined" || !recipe.pathLevel).map((recipe) => <option key={recipe.id} value={recipe.id}>{recipe.label}</option>)}</Select></div>)}</div></div>
                  <div className="flex items-center justify-between"><span className="text-[10px] text-fg-muted">Changes apply to this session.</span><button type="button" className="min-h-10 text-xs text-fg-accent" onClick={() => setEdits((all) => { const next = { ...all }; delete next[editKey]; return next; })}>Reset motion</button></div>
                </> : <p className="text-xs leading-relaxed text-fg-muted">This icon doesn’t have motion yet. You can still customize it and export a static SVG.</p>)}
                {module === "code" && <>
                  <div><label className="wv1-module-label" htmlFor="export-format">Export format</label><Select aria-label="Export format" id="export-format" value={format} onValueChange={(value) => setFormat(value as "react" | "svg")} className="wv1-module-select"><option value="react">React component · Animated</option><option value="svg">SVG · Static</option></Select></div>
                  <p className="text-xs leading-relaxed text-fg-muted">{format === "react" ? "Ready for React with motion/react. Your appearance and motion settings are included." : "A lightweight SVG with your size, color, and stroke settings. Animation is available with React."}</p>
                  <pre tabIndex={0} aria-label="Generated icon code" className="max-h-60 overflow-auto rounded-lg border border-line bg-tile p-3 font-mono text-[10px] leading-relaxed text-fg-muted focus-visible:outline-none focus-visible:ring-2"><code>{code || "No animation for this style. Choose SVG to export this icon."}</code></pre>
                  <div className="flex items-center gap-2 text-[10px] text-fg-muted"><Check size={12} className="text-fg-accent" />{size}px · {g.variant} · {format === "react" ? spec?.trigger ?? "static" : "static"}</div>
                </>}
              </div>
            </div>
            <div className="shrink-0 space-y-2 border-t border-line bg-app p-4">
              <div className="flex gap-2"><Button variant="primary" className="h-11 flex-1 text-[13px]" onClick={copy} disabled={!code}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? "Copied to clipboard" : format === "react" ? "Copy component" : "Copy SVG"}</Button><Button className="h-11 w-11" iconOnly aria-label={format === "react" ? "Download React component" : "Download SVG"} onClick={download} disabled={!code}><ArrowDownToLine size={16} /></Button></div>
              <p role="status" className={cn("text-center text-[10px]", copyError ? "text-danger" : "text-fg-muted")}>{copyError || (copied ? "Ready to make something great." : format === "react" ? "React + Motion · All settings included" : "Static SVG · All appearance settings included")}</p>
            </div>
          </> : <div className="wv1-workspace-empty"><MousePointer2 size={24} /><p>{g.loading ? "Preparing your preview…" : "Select an icon to make it yours."}</p></div>}
        </aside>}
      </div>
    </div>
  );
}
