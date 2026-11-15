"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronUp, History } from "lucide-react";
import { cn } from "@/lib/cn";
import { CURRENT_UI, UI_VERSIONS } from "./registry";
import { useUiHistory } from "./UiHistoryProvider";

const formatDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

/** Floating pill that lists every recorded home-page UI (oldest first) and switches between them. */
export function UiHistoryChip() {
  const { version, setVersion } = useUiHistory();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const active = UI_VERSIONS.find((v) => v.id === version) ?? UI_VERSIONS[UI_VERSIONS.length - 1];
  const index = UI_VERSIONS.indexOf(active);

  // ⌘↑ / ⌘↓ (Ctrl on Windows/Linux) steps to the previous / next recorded UI, oldest → newest.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      // Leave ⌘↑/⌘↓ alone in text fields, where they move the caret.
      if ((e.target as HTMLElement | null)?.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      const next = UI_VERSIONS[index + (e.key === "ArrowDown" ? 1 : -1)];
      if (next) setVersion(next.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, setVersion]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLButtonElement>('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
    listRef.current?.querySelector<HTMLButtonElement>('[aria-current="true"]')?.focus({ preventScroll: true });
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      const items = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
      const at = items.indexOf(document.activeElement as HTMLButtonElement);
      if (at === -1) return;
      e.preventDefault();
      items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="ui-history-chip fixed bottom-4 left-4 z-[70] font-sans text-fg">
      {open && (
        <div
          id={listId}
          className="absolute bottom-full left-0 mb-2 w-[min(360px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-line bg-raised shadow-raised"
        >
          <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
            <span className="text-[13px] font-semibold">UI history</span>
            <span className="font-mono text-[11px] text-fg-muted">{UI_VERSIONS.length} versions · ⌘↑ ⌘↓ to step</span>
          </div>
          <ul ref={listRef} className="max-h-[min(520px,calc(100dvh-120px))] overflow-y-auto p-1.5" aria-label="Recorded UIs">
            {UI_VERSIONS.map((v, i) => {
              const selected = v.id === active.id;
              const newGroup = v.group && UI_VERSIONS[i - 1]?.group !== v.group;
              return (
                <li key={v.id}>
                  {newGroup && (
                    <div className="px-2.5 pb-1 pt-2.5 text-[10px] font-medium uppercase tracking-[0.08em] text-fg-subtle">
                      {v.group} · {v.commit}
                    </div>
                  )}
                  <button
                    type="button"
                    aria-current={selected ? "true" : undefined}
                    onClick={() => {
                      setVersion(v.id);
                      setOpen(false);
                      triggerRef.current?.focus();
                    }}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl px-2.5 py-2 text-left transition-colors duration-150",
                      "focus-visible:outline-none focus-visible:ring-2",
                      selected ? "bg-accent-subtle" : "hover:bg-tile"
                    )}
                  >
                    <span className="mt-0.5 w-5 shrink-0 font-mono text-[11px] tabular-nums text-fg-subtle">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className={cn("truncate text-[13px] font-medium", selected && "text-fg-accent")}>{v.name}</span>
                        {v.id === CURRENT_UI && (
                          <span className="rounded-full bg-accent px-1.5 py-px text-[10px] font-medium text-fg-on-accent">Current</span>
                        )}
                        {v.proposed && (
                          <span className="rounded-full border border-line-selected px-1.5 py-px text-[10px] font-medium text-fg-accent">Proposed</span>
                        )}
                      </span>
                      <span className="mt-0.5 block font-mono text-[11px] text-fg-muted">
                        {formatDate(v.date)} · {v.commit}
                      </span>
                      <span className="mt-1 block text-[12px] leading-snug text-fg-muted">{v.description}</span>
                    </span>
                    {selected && <Check className="mt-0.5 h-4 w-4 shrink-0 text-fg-accent" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`UI history: showing ${active.name} (${index + 1} of ${UI_VERSIONS.length}). Choose another version`}
        aria-keyshortcuts="Meta+ArrowUp Meta+ArrowDown Control+ArrowUp Control+ArrowDown"
        title="UI history (⌘↑ / ⌘↓ to step)"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "press flex h-10 items-center gap-2 rounded-full border border-line bg-raised pl-3 pr-3.5 text-[13px] font-medium shadow-raised",
          "hover:bg-tile focus-visible:outline-none focus-visible:ring-2"
        )}
      >
        <History className="h-4 w-4 text-fg-accent" />
        <span className="max-w-[44vw] truncate">{active.name}</span>
        <span className="font-mono text-[11px] text-fg-muted">
          {index + 1}/{UI_VERSIONS.length}
        </span>
        <ChevronUp className={cn("h-3.5 w-3.5 text-fg-muted transition-transform duration-150", !open && "rotate-180")} />
      </button>
    </div>
  );
}
