"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { RefreshCw, ArrowRight, CheckCircle2 } from "lucide-react";
import { IngestionSummary } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Badge, EmptyState, SearchField, StatTile } from "@/components/ui/Display";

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

  const total = summary?.totalProcessed ?? 0;
  const errors = summary?.errorCount ?? 0;
  const flagged = summary?.flaggedIcons.length ?? 0;
  const successRate = total ? Math.round(((total - errors) / total) * 100) : 100;

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-20 pt-10 sm:px-6 lg:px-8 lg:pt-14">
      {/* Header */}
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight text-fg sm:text-4xl">Ingestion</h1>
          <p className="mt-3 text-base text-fg-muted">
            Normalizes raw Figma SVG exports to one viewBox, maps strokes and fills to{" "}
            <code className="rounded bg-track px-1 font-mono text-[0.9em] text-fg">currentColor</code>, and labels
            each path by its geometric role.
          </p>
        </div>
        <Button variant="primary" onClick={handleRunIngestion} disabled={running}>
          <RefreshCw className={`h-4 w-4 ${running ? "animate-spin" : ""}`} />
          {running ? "Ingesting…" : "Re-run ingestion"}
        </Button>
      </div>

      {/* Progress while running (Blank_2.7 › Progress Bar) */}
      {running && (
        <div className="mt-6" role="status" aria-label="Ingestion running">
          <div className="h-1.5 overflow-hidden rounded-full bg-track">
            <div className="h-full w-1/3 animate-pulse rounded-full bg-accent" />
          </div>
        </div>
      )}

      {/* KPIs */}
      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Icons processed"
          value={loading ? "—" : total.toLocaleString()}
          caption={`${(summary?.successCount ?? 0).toLocaleString()} succeeded`}
        />
        <StatTile
          tone="success"
          label="Success rate"
          value={loading ? "—" : `${successRate}%`}
          caption={`${errors} parse ${errors === 1 ? "error" : "errors"}`}
        />
        <StatTile
          tone="warning"
          label="Flagged for review"
          value={loading ? "—" : flagged.toLocaleString()}
          caption="Path-label confidence under 75%"
        />
        <StatTile
          tone={errors === 0 ? "accent" : "warning"}
          label="Asset health"
          value={errors === 0 ? "Ready" : "Check"}
          caption={errors === 0 ? "Clean SVGs with currentColor" : "Some files failed to parse"}
        />
      </div>

      {/* Flagged list */}
      <section className="mt-10" aria-labelledby="flagged-heading">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="flagged-heading" className="flex items-center gap-2 text-lg font-semibold text-fg">
              Flagged for review
              <Badge mono>{filteredFlagged.length.toLocaleString()}</Badge>
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-fg-muted">
              Multi-path icons where path labelling confidence was under 75%. Open one to check its labels in the
              Studio.
            </p>
          </div>
          <SearchField
            wrapperClassName="w-full sm:w-72"
            placeholder="Filter flagged icons"
            aria-label="Filter flagged icons"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            onClear={() => setSearchFilter("")}
          />
        </div>

        <div className="mt-4 overflow-hidden rounded-panel border border-line">
          {filteredFlagged.length === 0 ? (
            <div className="p-4">
              <EmptyState icon={<CheckCircle2 className="h-5 w-5" />} title={searchFilter ? "No matches" : "Nothing flagged"}>
                {searchFilter ? "No flagged icons match your filter." : "Every icon passed path labelling."}
              </EmptyState>
            </div>
          ) : (
            <ul className="max-h-[560px] divide-y divide-[color:var(--lc-border-divider)] overflow-y-auto">
              {filteredFlagged.slice(0, 100).map((item, idx) => {
                const parts = item.id.split("/");
                const category = parts[1] || "";
                const name = parts[2] || "";
                const detailUrl = `/icon/livecons/${encodeURIComponent(category)}/${encodeURIComponent(name)}`;
                return (
                  <li key={`${item.id}-${item.variant}-${idx}`}>
                    <Link
                      href={detailUrl}
                      className="group flex items-center justify-between gap-4 px-5 py-3.5 text-sm transition-colors duration-150 hover:bg-tile focus-visible:bg-tile focus-visible:outline-none"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Badge>{item.variant}</Badge>
                        <div className="min-w-0">
                          <p className="truncate text-fg">
                            <span className="text-fg-muted">{category} /</span> <span className="font-medium">{name}</span>
                          </p>
                          <p className="truncate text-xs text-fg-subtle">{item.reason}</p>
                        </div>
                      </div>
                      <span className="flex shrink-0 items-center gap-1.5 font-medium text-fg-accent">
                        Open in Studio
                        <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {filteredFlagged.length > 100 && (
          <p className="mt-2 text-xs text-fg-subtle">Showing the first 100. Filter to narrow the list.</p>
        )}
      </section>
    </div>
  );
}
