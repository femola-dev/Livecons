"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  FolderTree,
  ArrowRight,
  ShieldCheck,
  Search,
} from "lucide-react";
import { IngestionSummary } from "@/lib/types";

export default function IngestionPage() {
  const [summary, setSummary] = useState<IngestionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [searchFilter, setSearchFilter] = useState("");

  useEffect(() => {
    async function loadSummary() {
      try {
        const res = await fetch("/api/ingest");
        const data = await res.json();
        if (data.summary) {
          setSummary(data.summary);
        }
      } catch (err) {
        console.error("Failed to load ingestion summary:", err);
      } finally {
        setLoading(false);
      }
    }
    loadSummary();
  }, []);

  const handleRunIngestion = async () => {
    setRunning(true);
    try {
      const res = await fetch("/api/ingest", { method: "POST" });
      const data = await res.json();
      if (data.summary) {
        setSummary(data.summary);
      }
    } catch (err) {
      console.error("Ingestion failed:", err);
    } finally {
      setRunning(false);
    }
  };

  const filteredFlagged =
    summary?.flaggedIcons.filter((item) =>
      item.id.toLowerCase().includes(searchFilter.toLowerCase())
    ) || [];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/[0.08]">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/[0.08] border border-cyan-500/20 text-cyan-400 text-xs font-medium mb-3.5 shadow-sm">
            <FolderTree className="h-3.5 w-3.5 stroke-[2]" />
            <span>Automated Normalizer & Geometry Labeler</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
            Ingestion Studio
          </h1>

          <p className="mt-2.5 text-sm sm:text-[15px] text-slate-400 leading-relaxed">
            Standardizes raw Figma SVG exports, normalizes geometry to uniform viewBox coordinates,
            maps strokes and fills to <code className="text-cyan-300 font-mono">currentColor</code>, and
            applies geometric role heuristics.
          </p>
        </div>

        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={handleRunIngestion}
          disabled={running}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/25 transition-all duration-150 disabled:opacity-50 min-h-[42px]"
        >
          <RefreshCw className={`h-4 w-4 stroke-[2.2] ${running ? "animate-spin" : ""}`} />
          <span>{running ? "Ingesting Library..." : "Re-run Ingestion Pipeline"}</span>
        </motion.button>
      </div>

      {/* KPI Stats Overview */}
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl surface-card">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Total Ingested Icons</span>
            <FileCheck className="h-4 w-4 text-cyan-400 stroke-[2]" />
          </div>
          <div className="mt-3 text-3xl font-bold text-white tabular-nums tracking-tight">
            {summary?.totalProcessed || 0}
          </div>
          <span className="text-[11px] text-slate-500 font-medium">Across 12 categories</span>
        </div>

        <div className="p-5 rounded-2xl surface-card">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Pipeline Success Rate</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400 stroke-[2]" />
          </div>
          <div className="mt-3 text-3xl font-bold text-emerald-400 tabular-nums tracking-tight">
            {summary?.totalProcessed
              ? `${Math.round(((summary.totalProcessed - summary.errorCount) / summary.totalProcessed) * 100)}%`
              : "100%"}
          </div>
          <span className="text-[11px] text-slate-500 font-medium">0 XML or parse exceptions</span>
        </div>

        <div className="p-5 rounded-2xl surface-card">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Flagged for Review</span>
            <AlertTriangle className="h-4 w-4 text-amber-400 stroke-[2]" />
          </div>
          <div className="mt-3 text-3xl font-bold text-amber-400 tabular-nums tracking-tight">
            {summary?.flaggedIcons.length || 0}
          </div>
          <span className="text-[11px] text-slate-500 font-medium">Confidence &lt; 75% on multi-paths</span>
        </div>

        <div className="p-5 rounded-2xl surface-card">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Asset Health</span>
            <ShieldCheck className="h-4 w-4 text-blue-400 stroke-[2]" />
          </div>
          <div className="mt-3 text-xl font-bold text-blue-400 tracking-tight pt-1">
            Production Ready
          </div>
          <span className="text-[11px] text-slate-500 font-medium">Clean SVGs with currentColor</span>
        </div>
      </div>

      {/* Flagged Icons Inspection Table */}
      <div className="mt-8 rounded-3xl surface-panel overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              Icons Flagged for Review (
              <span className="tabular-nums font-mono">{filteredFlagged.length}</span>)
            </h2>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Complex composite icons with multiple overlapping paths where confidence was under
              75%. Click any row to review or adjust path labels in the Studio.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500 stroke-[1.75]" />
            <input
              type="text"
              placeholder="Filter flagged icons..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950/80 border border-white/[0.08] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/60"
            />
          </div>
        </div>

        <div className="max-h-[500px] overflow-y-auto divide-y divide-white/[0.04]">
          {filteredFlagged.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              No flagged icons match your query.
            </div>
          ) : (
            filteredFlagged.slice(0, 100).map((item, idx) => {
              const parts = item.id.split("/");
              const category = parts[1] || "";
              const name = parts[2] || "";
              const detailUrl = `/icon/livecons/${encodeURIComponent(category)}/${encodeURIComponent(name)}`;

              return (
                <div
                  key={`${item.id}-${item.variant}-${idx}`}
                  className="p-4 sm:px-6 flex items-center justify-between hover:bg-slate-800/25 transition-colors duration-150 text-xs"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="px-2.5 py-1 rounded-md bg-white/[0.06] border border-white/[0.06] text-slate-400 font-mono text-[10px]">
                      {item.variant}
                    </span>
                    <div>
                      <div className="font-medium text-slate-200">
                        {category} / <span className="text-white font-semibold">{name}</span>
                      </div>
                      <div className="text-[11px] text-slate-500">{item.reason}</div>
                    </div>
                  </div>

                  <Link
                    href={detailUrl}
                    className="flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 font-semibold transition-colors duration-150 min-h-[36px]"
                  >
                    <span>Open in Studio</span>
                    <ArrowRight className="h-3.5 w-3.5 stroke-[2]" />
                  </Link>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
