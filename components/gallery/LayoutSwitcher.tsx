"use client";

import { useCallback, useEffect, useState } from "react";
import { Command, Focus, LayoutGrid, PanelLeft, PanelRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export type LayoutId = "browse" | "library" | "inspector" | "focus" | "spotlight";

export const LAYOUTS: { id: LayoutId; label: string; hint: string; icon: LucideIcon }[] = [
  { id: "browse", label: "Browse", hint: "Discover: hero, chips and a roomy grid", icon: LayoutGrid },
  { id: "library", label: "Library", hint: "Navigate: category sidebar and a dense grid", icon: PanelLeft },
  { id: "inspector", label: "Inspector", hint: "Compare: grid with a live detail panel", icon: PanelRight },
  { id: "focus", label: "Focus", hint: "Review: one icon at a time, J/K to step", icon: Focus },
  { id: "spotlight", label: "Spotlight", hint: "Find: search first, keyboard driven", icon: Command },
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

  // 1–5 switch layouts when you are not typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest("input, textarea, select, [contenteditable]")) return;
      const n = Number(e.key);
      if (n >= 1 && n <= LAYOUTS.length) {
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

/** Floating pill to switch gallery layouts (keys 1–5). */
export function LayoutSwitcher({ value, onChange }: { value: LayoutId; onChange: (id: LayoutId) => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
      <div
        role="radiogroup"
        aria-label="Gallery layout"
        className="pointer-events-auto flex items-center gap-0.5 rounded-full border border-line-control bg-raised p-1 shadow-raised"
      >
        {LAYOUTS.map((l, i) => {
          const active = l.id === value;
          const Icon = l.icon;
          return (
            <button
              key={l.id}
              type="button"
              role="radio"
              aria-checked={active}
              title={`${l.hint} (${i + 1})`}
              onClick={() => onChange(l.id)}
              className={cn(
                "press flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium",
                "focus-visible:outline-none focus-visible:ring-2",
                active ? "bg-accent text-fg-on-accent" : "text-fg-muted hover:bg-track hover:text-fg"
              )}
            >
              <Icon className="h-4 w-4" />
              <span className={cn(active ? "inline" : "hidden md:inline")}>{l.label}</span>
              <kbd className={cn("hidden font-mono text-[11px] lg:inline", active ? "opacity-70" : "text-fg-subtle")}>
                {i + 1}
              </kbd>
            </button>
          );
        })}
      </div>
    </div>
  );
}
