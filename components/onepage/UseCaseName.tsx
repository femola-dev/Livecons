"use client";

import { useEffect, useState } from "react";
import type { Gallery } from "@/components/gallery/useGallery";
import { Icon } from "@/components/ui/brand-icons";
import { Pressable } from "./micro";
import { OWNER_MODE, type OnePage } from "./useOnePage";

/** Inline editing keeps the user in the category they are organising. */
export function UseCaseName({ g, s }: { g: Gallery; s: OnePage }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(g.category);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { setEditing(false); setName(g.category); setError(""); }, [g.category, g.library]);
  if (!OWNER_MODE || g.category === "All" || g.libraries.find((p) => p.id === g.library)?.source !== "upload") return null;
  if (!editing) return <Pressable size="sm" onClick={() => { setName(g.category); setEditing(true); }}><Icon.tune size={13} />Rename use case</Pressable>;
  return <form className="space-y-2 rounded-xl border border-line bg-tile p-3" onSubmit={async (event) => {
    event.preventDefault(); if (busy || !name.trim()) return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/ingest/use-case", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ libraryId: g.library, category: g.category, name }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      s.remapIconIds(data.idMap);
      g.setCategory(name.trim());
      g.retry();
      window.dispatchEvent(new Event("livecons:packs-changed"));
      s.toast("Use case renamed"); setEditing(false);
    } catch (err) { setError(err instanceof Error ? err.message : "Couldn’t rename this use case."); }
    finally { setBusy(false); }
  }}>
    <label htmlFor="rename-use-case" className="block text-xs font-medium">Rename {g.category}</label>
    <div className="flex flex-wrap items-center gap-2">
      <input id="rename-use-case" autoFocus maxLength={80} value={name} onChange={(event) => setName(event.target.value)} disabled={busy} className="h-10 min-w-0 flex-1 rounded-lg border border-line-control bg-app px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-accent" onKeyDown={(event) => { if (event.key === "Escape" && !busy) { event.stopPropagation(); setEditing(false); } }} />
      <Pressable tone="primary" type="submit" disabled={busy || !name.trim() || name.trim() === g.category}>{busy ? "Saving…" : "Save name"}</Pressable>
      <Pressable onClick={() => setEditing(false)} disabled={busy}>Cancel</Pressable>
    </div>
    <p className="text-[11px] leading-relaxed text-fg-muted">Applies to all icons and styles in this use case. Future imports still recognise the original folder name.</p>
    {error && <p role="alert" className="text-xs text-warning">{error}</p>}
  </form>;
}
