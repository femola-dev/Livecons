"use client";

import { motion } from "motion/react";
import React, { useEffect, useRef, useState } from "react";
import type { IngestionSummary } from "@/lib/types";
import { cn } from "@/lib/cn";
import { Icon } from "./icons";
import { Pressable, ScrollArea, Swap, Ticker } from "./micro";
import { useSprings } from "./physics";
import type { OnePage } from "./useOnePage";

function Stat({ label, value, caption, dot, index }: { label: string; value: React.ReactNode; caption: string; dot: string; index: number }) {
  const { band, reduced } = useSprings();
  return (
    <motion.div initial={reduced ? false : { opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...band, delay: reduced ? 0 : index * 0.05 }}
      className="rounded-2xl border border-line bg-tile p-4">
      <div className="flex items-center gap-2 text-[11px] font-medium text-fg-muted"><span className={cn("h-2 w-2 rounded-full", dot)} />{label}</div>
      <div className="mt-1.5 font-mono text-2xl font-medium tracking-tight">{value}</div>
      <div className="mt-0.5 text-[11px] text-fg-muted">{caption}</div>
    </motion.div>
  );
}

/**
 * Centre module in Import: the old /ingest page, opened in place. Flagged icons open straight
 * in the Studio instead of navigating to another page.
 */
export function ImportView({ s }: { s: OnePage }) {
  const [summary, setSummary] = useState<IngestionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [armed, setArmed] = useState(false);
  const [filter, setFilter] = useState("");
  const armTimer = useRef<number>();
  const { band, tap } = useSprings();

  useEffect(() => {
    let alive = true;
    fetch("/api/ingest")
      .then((res) => res.json())
      .then((data) => { if (alive && data.summary) setSummary(data.summary); })
      .catch(() => { if (alive) s.toast("Couldn’t load the last import", "warn"); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; window.clearTimeout(armTimer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-running rewrites the icon registry, so the button asks for a second press.
  const run = async () => {
    if (!armed) {
      setArmed(true);
      armTimer.current = window.setTimeout(() => setArmed(false), 3200);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setRunning(true);
    try {
      const res = await fetch("/api/ingest", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.summary) throw new Error();
      setSummary(data.summary);
      s.toast("Import finished");
    } catch {
      s.toast("Import failed", "warn");
    } finally {
      setRunning(false);
    }
  };

  const total = summary?.totalProcessed ?? 0;
  const errors = summary?.errorCount ?? 0;
  const flaggedAll = summary?.flaggedIcons ?? [];
  const q = filter.trim().toLowerCase();
  const flagged = q ? flaggedAll.filter((item) => item.id.toLowerCase().includes(q)) : flaggedAll;
  const rate = total ? Math.round(((total - errors) / total) * 100) : 100;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <div className="min-w-0">
          <h1 className="text-base font-semibold tracking-tight">Import</h1>
          <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-fg-muted">Normalizes the Figma SVG exports to one viewBox, maps strokes and fills to <code className="rounded bg-track px-1 font-mono text-[0.92em] text-fg">currentColor</code>, and labels each path by its role.</p>
        </div>
        <Pressable tone={armed ? "soft" : "primary"} onClick={run} disabled={running}>
          <motion.span className="inline-flex" animate={running ? { rotate: 360 } : { rotate: 0 }} transition={running ? { repeat: Infinity, duration: 0.9, ease: "linear" } : { duration: 0 }}><Icon.replay size={15} /></motion.span>
          <Swap id={running ? "run" : armed ? "arm" : "idle"}><span>{running ? "Importing…" : armed ? "Press again to confirm" : "Re-run import"}</span></Swap>
        </Pressable>
      </div>

      <ScrollArea className="min-h-0 flex-1" contentClassName="p-5">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Stat index={0} dot="bg-fg-subtle" label="Icons processed" value={loading ? "—" : <Ticker value={total} />} caption={`${(summary?.successCount ?? 0).toLocaleString()} succeeded`} />
          <Stat index={1} dot="bg-success" label="Success rate" value={loading ? "—" : `${rate}%`} caption={`${errors} parse ${errors === 1 ? "error" : "errors"}`} />
          <Stat index={2} dot="bg-warning" label="Flagged for review" value={loading ? "—" : <Ticker value={flaggedAll.length} />} caption="Path-label confidence under 75%" />
          <Stat index={3} dot={errors === 0 ? "bg-accent" : "bg-warning"} label="Asset health" value={errors === 0 ? "Ready" : "Check"} caption={errors === 0 ? "Clean SVGs with currentColor" : "Some files failed to parse"} />
        </div>

        <div className="mt-7 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold">Flagged for review<span className="rounded-md bg-track px-1.5 py-0.5 font-mono text-[11px] font-medium text-fg-muted"><Ticker value={flagged.length} /></span></h2>
            <p className="mt-1 text-xs text-fg-muted">Multi-path icons whose labels were a guess. Open one to check it in the Studio.</p>
          </div>
          <label className="relative flex h-10 w-full items-center rounded-xl border border-line-control bg-tile transition-[border-color,box-shadow] duration-200 focus-within:border-line-selected focus-within:shadow-[0_0_0_4px_rgb(var(--lc-accent-rgb)/0.12)] sm:w-64">
            <Icon.search size={15} className="pointer-events-none absolute left-3 text-fg-muted" />
            <input type="search" aria-label="Filter flagged icons" placeholder="Filter flagged icons" value={filter} onChange={(e) => setFilter(e.target.value)} className="h-full w-full rounded-xl bg-transparent pl-9 pr-3 text-[13px] outline-none placeholder:text-fg-muted" />
          </label>
        </div>

        <div className="mt-3 overflow-hidden rounded-2xl border border-line">
          {flagged.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-subtle text-fg-accent"><Icon.approve size={20} /></span>
              <p className="text-sm font-semibold">{loading ? "Loading the last import…" : q ? "No matches" : "Nothing flagged"}</p>
              {!loading && <p className="text-xs text-fg-muted">{q ? "No flagged icons match your filter." : "Every icon passed path labelling."}</p>}
            </div>
          ) : (
            <ul className="divide-y divide-[color:var(--lc-border-divider)]">
              {flagged.slice(0, 80).map((item, index) => {
                const [, category = "", name = ""] = item.id.split("/");
                return (
                  <li key={`${item.id}-${item.variant}-${index}`}>
                    <motion.button type="button" onClick={() => s.openInStudio(item.id, item.variant)} whileTap={{ scale: 0.99 }} transition={tap}
                      className="group flex w-full items-center justify-between gap-4 px-4 py-3 text-left text-[13px] transition-colors duration-150 hover:bg-tile focus-visible:bg-tile focus-visible:outline-none">
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="rounded-md bg-track px-1.5 py-0.5 text-[11px] font-medium text-fg-muted">{item.variant}</span>
                        <span className="min-w-0">
                          <span className="block truncate"><span className="text-fg-muted">{category} /</span> <span className="font-medium">{name}</span></span>
                          <span className="block truncate text-[11px] text-fg-subtle">{item.reason}</span>
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-fg-accent">
                        <span className="hidden sm:inline">Open in Studio</span>
                        <motion.span className="inline-flex" initial={false} whileHover={{ x: 3 }} transition={band}><Icon.forward size={14} className="transition-transform duration-200 group-hover:translate-x-1" /></motion.span>
                      </span>
                    </motion.button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {flagged.length > 80 && <p className="mt-2 text-[11px] text-fg-subtle">Showing the first 80. Filter to narrow the list.</p>}
      </ScrollArea>
    </div>
  );
}
