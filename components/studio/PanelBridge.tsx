"use client";

import { useDialKit } from "dialkit";
import { useEffect, useRef, useState } from "react";
import { dialValuesToSpec, sameMotion, specToDialConfig } from "@/lib/motion/dial";
import type { MotionSpec } from "@/lib/motion/types";

/**
 * Registers a DialKit panel for one spec and reports edits back as a new spec.
 * The config is built once per mount, so the parent must remount it (via `key`)
 * whenever the control set changes — use `shapeKey(spec)`.
 */
export function PanelBridge({
  spec,
  title,
  panelId,
  ownerMode,
  onChange,
  onAction,
}: {
  spec: MotionSpec;
  title: string;
  panelId: string;
  ownerMode: boolean;
  onChange: (next: MotionSpec) => void;
  onAction: (action: string) => void;
}) {
  const [config] = useState(() => specToDialConfig(spec, { ownerMode }));
  const actionRef = useRef(onAction);
  actionRef.current = onAction;
  const values = useDialKit(title, config, {
    id: panelId,
    onAction: (a) => actionRef.current(a),
  });

  const specRef = useRef(spec);
  specRef.current = spec;
  const changeRef = useRef(onChange);
  changeRef.current = onChange;
  const valuesKey = JSON.stringify(values);
  const previousValues = useRef<Record<string, unknown> | null>(null);

  useEffect(() => {
    const snapshot = JSON.parse(valuesKey) as Record<string, unknown>;
    const previous = previousValues.current;
    previousValues.current = snapshot;
    // Register the initial panel values without treating normalization as an edit.
    if (!previous) return;
    const next = dialValuesToSpec(snapshot, specRef.current, previous);
    if (!sameMotion(next, specRef.current)) changeRef.current(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valuesKey]);

  return null;
}
