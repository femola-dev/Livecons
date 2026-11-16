"use client";

import { useState } from "react";
import { Bookmark, Check } from "@/components/ui/brand-icons";
import { cn } from "@/lib/utils/cn";
import type { IconMetadata } from "@/lib/types";
import type { Gallery } from "@/components/gallery/useGallery";
import { Glyph } from "@/components/gallery/parts";

export function WorkspaceTile({ icon, g, onSelect, saved, onSave }: {
  icon: IconMetadata; g: Omit<Gallery, "selected"> & { selected: IconMetadata | null }; onSelect: () => void; saved: boolean; onSave: () => void;
}) {
  const [active, setActive] = useState(false);
  const selected = g.selected?.id === icon.id;
  return (
    <div className={cn("workspace-tile group relative flex min-w-0 flex-col rounded-xl border", selected ? "border-line-selected bg-accent-subtle" : "border-line bg-app hover:border-line-hover hover:shadow-xs")}
      onMouseEnter={() => setActive(true)} onMouseLeave={() => setActive(false)}
      onFocus={() => setActive(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setActive(false); }}>
      <button type="button" aria-label={`Select ${icon.name}`} aria-pressed={selected} onClick={onSelect}
        className="absolute inset-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset" />
      <span className={cn("pointer-events-none absolute left-3 top-3 flex h-4 w-4 items-center justify-center rounded-full", selected ? "bg-accent text-fg-on-accent" : "opacity-0")}><Check size={10} /></span>
      <button type="button" aria-label={`${saved ? "Unsave" : "Save"} ${icon.name}`} aria-pressed={saved} onClick={onSave}
        className={cn("tile-save absolute right-0 top-0 z-10 flex h-10 w-10 items-center justify-center rounded-lg transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2", saved ? "text-fg-accent" : "text-fg-muted opacity-0 hover:text-fg group-hover:opacity-100 group-focus-within:opacity-100")}>
        <Bookmark size={14} fill={saved ? "currentColor" : "none"} />
      </button>
      <div className={cn("pointer-events-none flex flex-1 items-center justify-center", selected ? "text-fg-accent" : "text-fg")}>
        <Glyph icon={icon} variant={g.variant} motion={g.motion[icon.id]} size={32} play={active} paused={g.paused} />
      </div>
      <span className={cn("pointer-events-none truncate px-3 pb-3 text-center text-xs", selected ? "font-medium text-fg-accent" : "text-fg-muted")} title={icon.name}>{icon.name}</span>
    </div>
  );
}

