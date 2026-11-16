"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Columns3,
  Command,
  Focus,
  Frame,
  LayoutDashboard,
  LayoutGrid,
  Palette,
  PanelLeft,
  PanelRight,
  Wand2,
  type IconType,
} from "@/components/ui/brand-icons";
import { cn } from "@/lib/cn";

export type LayoutId =
  | "browse"
  | "library"
  | "inspector"
  | "focus"
  | "spotlight"
  | "workspace"
  | "canvas"
  | "customize"
  | "guided"
  | "board";

/** 1–5: page explorations. 6–10: modular, one screen built from shared panels (modules.tsx). */
export const LAYOUTS: { id: LayoutId; label: string; hint: string; icon: IconType; group: "page" | "modular" }[] = [
  { id: "browse", label: "Browse", hint: "Discover: hero, chips and a roomy grid", icon: LayoutGrid, group: "page" },
  { id: "library", label: "Library", hint: "Navigate: category sidebar and a dense grid", icon: PanelLeft, group: "page" },
  { id: "inspector", label: "Inspector", hint: "Compare: grid with a live detail panel", icon: PanelRight, group: "page" },
  { id: "focus", label: "Focus", hint: "Review: one icon at a time, J/K to step", icon: Focus, group: "page" },
  { id: "spotlight", label: "Spotlight", hint: "Find: search first, keyboard driven", icon: Command, group: "page" },
  { id: "workspace", label: "Workspace", hint: "Modular: library, results and an app panel, docked", icon: Columns3, group: "modular" },
  { id: "canvas", label: "Canvas", hint: "Modular: floating layers, tool pill and inspector", icon: Frame, group: "modular" },
  { id: "customize", label: "Customize", hint: "Modular: restyle the whole grid from a theme sheet", icon: Palette, group: "modular" },
  { id: "guided", label: "Guided", hint: "Modular: three questions narrow the library", icon: Wand2, group: "modular" },
  { id: "board", label: "Board", hint: "Modular: widget board, show or hide each module", icon: LayoutDashboard, group: "modular" },
];

const STORAGE_KEY = "livecons-layout";
const isLayout = (v: unknown): v is LayoutId => LAYOUTS.some((l) => l.id === v);

/** Current layout: ?layout= wins, then the saved choice, then Browse. */
export function useLayout() {
  const [layout, setLayoutState] = useState<LayoutId>("browse");

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("layout");
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch {
      /* storage unavailable */
    }
    const next = isLayout(fromUrl) ? fromUrl : isLayout(saved) ? saved : "browse";
    setLayoutState(next);
  }, []);

  const setLayout = useCallback((id: LayoutId) => {
    setLayoutState(id);
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      /* storage unavailable */
    }
    const url = new URL(window.location.href);
    url.searchParams.set("layout", id);
    window.history.replaceState(null, "", url);
  }, []);

  // 1–9 and 0 switch layouts (0 is the tenth) when you are not typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest("input, textarea, select, [role=combobox], [role=listbox], [contenteditable]")) return;
      if (!/^[0-9]$/.test(e.key)) return;
      const n = e.key === "0" ? 10 : Number(e.key);
      if (n <= LAYOUTS.length) {
        // Swallow the key so it can't land in a search box the new layout focuses.
        e.preventDefault();
        setLayout(LAYOUTS[n - 1].id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setLayout]);

  return { layout, setLayout };
}

/** Floating pill to switch gallery layouts (keys 1–9, 0). A divider splits page and modular explorations. */
export function LayoutSwitcher({ value, onChange }: { value: LayoutId; onChange: (id: LayoutId) => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
      <div
        role="radiogroup"
        aria-label="Gallery layout"
        className="pointer-events-auto flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-line-control bg-raised p-1 shadow-raised"
      >
        {LAYOUTS.map((l, i) => {
          const active = l.id === value;
          const Icon = l.icon;
          const key = i === 9 ? "0" : String(i + 1);
          return (
            <React.Fragment key={l.id}>
            {i > 0 && LAYOUTS[i - 1].group !== l.group && <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-line" />}
            <button
              type="button"
              role="radio"
              aria-checked={active}
              title={`${l.hint} (${key})`}
              onClick={() => onChange(l.id)}
              className={cn(
                "press flex h-9 shrink-0 items-center gap-2 rounded-full px-3 text-[13px] font-medium",
                "focus-visible:outline-none focus-visible:ring-2",
                active ? "bg-accent text-fg-on-accent" : "text-fg-muted hover:bg-track hover:text-fg"
              )}
            >
              <Icon className="h-4 w-4" />
              <span className={cn(active ? "inline" : "hidden 2xl:inline")}>{l.label}</span>
              <kbd className={cn("hidden font-mono text-[11px] xl:inline", active ? "opacity-70" : "text-fg-subtle")}>
                {key}
              </kbd>
            </button>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
