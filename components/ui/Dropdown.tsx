"use client";

import React, { Children, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils/cn";
import { slugify } from "@/lib/utils/slugify";
import { CATEGORY_ICON, Icon, type IconType } from "./brand-icons";

export interface DropdownOption {
  value: string;
  label: React.ReactNode;
  text?: string;
  description?: string;
  count?: string | number;
  icon?: IconType;
  disabled?: boolean;
}

const textOf = (node: React.ReactNode): string => Children.toArray(node).map((child): string =>
  isValidElement<{ children?: React.ReactNode }>(child) ? textOf(child.props.children) : String(child ?? "")
).join("");

function optionIcon(key?: string): IconType | undefined {
  if (!key) return undefined;
  if (key.startsWith("category:")) return Object.hasOwn(CATEGORY_ICON, key.slice(9)) ? CATEGORY_ICON[key.slice(9)] : Icon.shapes;
  return Object.hasOwn(Icon, key) ? Icon[key as keyof typeof Icon] : undefined;
}

function readOptions(children: React.ReactNode): DropdownOption[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<Record<string, unknown> & { children?: React.ReactNode }>(child)) return [];
    if (child.type !== "option") return readOptions(child.props.children);
    const text = textOf(child.props.children);
    return [{ value: String(child.props.value ?? text), label: child.props.children, text,
      disabled: !!child.props.disabled, description: child.props["data-description"] as string | undefined,
      count: child.props["data-count"] as string | number | undefined, icon: optionIcon(child.props["data-icon"] as string | undefined) }];
  });
}

type Position = { left: number; top: number; width: number; maxHeight: number };

/** Fixed portals escape scrolling inspectors; geometry follows scroll, resize and content changes. */
function useDropdown(itemCount: number) {
  const anchor = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const control = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [position, setPosition] = useState<Position | null>(null);
  const id = useId();
  const update = useCallback(() => {
    const rect = anchor.current?.getBoundingClientRect();
    if (!rect) return;
    const viewport = window.visualViewport;
    const height = viewport?.height ?? window.innerHeight;
    const width = viewport?.width ?? window.innerWidth;
    const offsetTop = viewport?.offsetTop ?? 0;
    const offsetLeft = viewport?.offsetLeft ?? 0;
    const above = rect.top - offsetTop - 14;
    const below = height + offsetTop - rect.bottom - 14;
    const estimated = Math.min(360, 46 + itemCount * 56);
    const flip = below < estimated && above > below;
    const maxHeight = Math.max(64, Math.min(360, flip ? above : below));
    const actualHeight = Math.min(panel.current?.scrollHeight || estimated, maxHeight);
    const menuWidth = Math.min(Math.max(rect.width, 256), width - 16);
    const next = { left: Math.max(offsetLeft + 8, Math.min(rect.left, offsetLeft + width - menuWidth - 8)),
      top: flip ? Math.max(offsetTop + 8, rect.top - actualHeight - 6) : rect.bottom + 6, width: menuWidth, maxHeight };
    setPosition((previous) => previous && Object.keys(next).every((key) => previous[key as keyof Position] === next[key as keyof Position]) ? previous : next);
  }, [itemCount]);
  useLayoutEffect(() => {
    if (!open) { setPosition(null); return; }
    update();
    const observer = new ResizeObserver(update);
    if (anchor.current) observer.observe(anchor.current);
    if (panel.current) observer.observe(panel.current);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    window.visualViewport?.addEventListener("resize", update);
    window.visualViewport?.addEventListener("scroll", update);
    return () => {
      observer.disconnect(); window.removeEventListener("resize", update); window.removeEventListener("scroll", update, true);
      window.visualViewport?.removeEventListener("resize", update); window.visualViewport?.removeEventListener("scroll", update);
    };
  }, [open, update]);
  useLayoutEffect(() => { if (open && position) update(); }, [open, position, update]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!(control.current ?? anchor.current)?.contains(event.target as Node) && !panel.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  useEffect(() => {
    if (open && active >= 0) panel.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, position?.maxHeight]);
  return { anchor, panel, control, open, setOpen, active, setActive, position, id };
}

type DropdownState = ReturnType<typeof useDropdown>;
function nextOption(options: DropdownOption[], active: number, direction: number) {
  for (let step = 1; step <= options.length; step++) {
    const at = (active + direction * step + options.length * 2) % options.length;
    if (!options[at]?.disabled) return at;
  }
  return -1;
}

function DropdownPanel({ state, options, value, label, onChoose, fallbackIcon = Icon.shapes }: {
  state: DropdownState; options: DropdownOption[]; value: string; label: string; onChoose: (value: string) => void; fallbackIcon?: IconType;
}) {
  if (!state.open || !state.position) return null;
  return createPortal(<div ref={state.panel} className="lc-menu-surface fixed z-[10020] flex flex-col overflow-hidden p-1.5 font-sans text-fg" style={state.position}>
    <div className="shrink-0 px-2.5 pb-2 pt-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">{label}</div>
    <div id={state.id} role="listbox" aria-label={label} className="min-h-0 overflow-y-auto overscroll-contain">
      {options.length ? options.map((option, index) => {
        const selected = option.value === value;
        const active = state.active === index;
        const Glyph = option.icon ?? fallbackIcon;
        return <div key={`${option.value}-${index}`} id={`${state.id}-${index}`} role="option" aria-selected={selected} aria-disabled={option.disabled || undefined}
          data-index={index} data-active={active || undefined}
          onPointerDown={(event) => event.preventDefault()}
          onPointerMove={() => { if (!option.disabled && !active) state.setActive(index); }}
          onClick={() => { if (!option.disabled) onChoose(option.value); }}
          className={cn("flex min-h-10 cursor-pointer items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-[13px] transition-colors duration-100",
            selected ? "bg-accent-subtle text-fg-accent" : active ? "bg-tile text-fg" : "text-fg-muted", option.disabled && "pointer-events-none cursor-default opacity-40")}>
          <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-lg", selected ? "bg-accent/10 text-fg-accent" : "bg-track text-fg-muted")}><Glyph size={16} /></span>
          <span className="min-w-0 flex-1"><span className={cn("block truncate", selected && "font-medium")}>{option.label}</span>{option.description && <span className="mt-0.5 block truncate text-[11px] font-normal text-fg-muted">{option.description}</span>}</span>
          {option.count !== undefined && <span className="shrink-0 font-mono text-[10px] tabular-nums text-fg-subtle">{option.count}</span>}
          <span className="flex w-4 shrink-0 justify-center">{selected && <Icon.check size={16} />}</span>
        </div>;
      }) : <p className="px-3 py-5 text-center text-xs text-fg-muted">No options available</p>}
    </div>
  </div>, document.body);
}

function iconForLabel(label: string): IconType {
  if (/pack|librar/i.test(label)) return Icon.library;
  if (/category|use case/i.test(label)) return Icon.shapes;
  if (/status|approval/i.test(label)) return Icon.approve;
  if (/speed|play|trigger/i.test(label)) return Icon.play;
  if (/export|format/i.test(label)) return Icon.code;
  return Icon.motion;
}

type FieldProps = Pick<React.InputHTMLAttributes<HTMLInputElement>, "id" | "name" | "className" | "disabled" | "required" | "title" | "aria-label" | "aria-labelledby" | "aria-describedby" | "tabIndex">;
export function Select({ value, onValueChange, children, className, menuLabel, icon: Glyph, ...props }: FieldProps & {
  value: string; onValueChange: (value: string) => void; children: React.ReactNode; menuLabel?: string; icon?: IconType;
}) {
  const options = useMemo(() => readOptions(children), [children]);
  const state = useDropdown(options.length);
  const typeahead = useRef({ text: "", at: 0 });
  const current = options.find((option) => option.value === value);
  const label = menuLabel ?? props["aria-label"] ?? props.title ?? props.id?.replace(/-/g, " ") ?? "Choose an option";
  const LeadingIcon = Glyph ?? iconForLabel(label);
  const choose = (next: string) => { state.setOpen(false); state.anchor.current?.focus({ preventScroll: true }); onValueChange(next); };
  const show = (direction = 1) => {
    const at = options.findIndex((option) => option.value === value && !option.disabled);
    state.setActive(at >= 0 ? at : nextOption(options, direction > 0 ? -1 : 0, direction)); state.setOpen(true);
  };
  return <>
    <button {...props} id={props.id} ref={state.anchor as React.RefObject<HTMLButtonElement>} type="button" role="combobox" aria-haspopup="listbox"
      aria-expanded={state.open} aria-controls={state.open ? state.id : undefined} aria-activedescendant={state.open && state.active >= 0 ? `${state.id}-${state.active}` : undefined}
      aria-required={props.required || undefined} disabled={props.disabled || !options.some((option) => !option.disabled)}
      onClick={() => state.open ? state.setOpen(false) : show()}
      onBlur={() => state.setOpen(false)}
      onKeyDown={(event) => {
        if (event.metaKey || event.ctrlKey) return;
        if (event.key === "Tab") { state.setOpen(false); return; }
        if (event.key === "Escape" && !state.open) return;
        event.stopPropagation();
        if (event.key === "Escape") { if (state.open) { event.preventDefault(); state.setOpen(false); } return; }
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault(); const direction = event.key === "ArrowDown" ? 1 : -1;
          if (!state.open) show(direction); else state.setActive(nextOption(options, state.active, direction));
        } else if (event.key === "Home" || event.key === "End") {
          event.preventDefault(); state.setOpen(true); state.setActive(nextOption(options, event.key === "Home" ? -1 : 0, event.key === "Home" ? 1 : -1));
        } else if (event.key === "Enter" || event.key === " ") {
          event.preventDefault(); if (!state.open) show(); else if (state.active >= 0 && !options[state.active]?.disabled) choose(options[state.active].value);
        } else if (event.key.length === 1 && !event.altKey) {
          event.preventDefault(); const now = Date.now();
          const text = now - typeahead.current.at < 650 ? typeahead.current.text + event.key.toLowerCase() : event.key.toLowerCase();
          typeahead.current = { text, at: now };
          const match = options.findIndex((option) => !option.disabled && (option.text ?? "").toLowerCase().startsWith(text));
          if (match >= 0) { state.setOpen(true); state.setActive(match); }
        }
      }}
      className={cn("lc-select-trigger flex h-10 min-w-0 items-center gap-2 rounded-[10px] border border-line-control bg-field px-3 text-left text-xs text-fg shadow-xs transition-[border-color,box-shadow,background-color,transform] duration-150 hover:border-line-hover hover:bg-tile focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-app active:scale-[0.96] disabled:pointer-events-none disabled:opacity-45", state.open && "border-line-selected bg-accent-subtle", className)}>
      <LeadingIcon size={15} className="shrink-0 text-fg-muted" /><span className="min-w-0 flex-1 truncate">{current?.label ?? value}</span><Icon.chevronDown size={15} className={cn("ml-auto shrink-0 text-fg-subtle transition-transform duration-150", state.open && "rotate-180")} />
    </button>
    {props.name && <input type="hidden" name={props.name} value={value} disabled={props.disabled} />}
    <DropdownPanel state={state} options={options} value={value} label={label} fallbackIcon={LeadingIcon} onChoose={choose} />
  </>;
}

/** Free-text pack naming with the same branded menu as fixed-choice fields. */
export function Combobox({ value, onValueChange, options, className, ...props }: FieldProps & {
  value: string; onValueChange: (value: string) => void; options: DropdownOption[]; placeholder?: string; maxLength?: number; autoComplete?: string;
}) {
  const query = value.trim().toLowerCase();
  const identity = slugify(value);
  const matches = options.filter((option) => (option.text ?? textOf(option.label)).toLowerCase().includes(query) || (identity && slugify(option.value).includes(identity)));
  const exact = !!identity && options.some((option) => slugify(option.value) === identity);
  const choices = identity && !exact ? [...matches, { value: value.trim(), label: `Create “${value.trim()}”`, description: "A new icon pack", icon: Icon.importIcons }] : matches;
  const state = useDropdown(choices.length);
  const choose = (next: string) => { state.anchor.current?.focus({ preventScroll: true }); state.setOpen(false); onValueChange(next); };
  return <div ref={state.control} className="relative">
    <Icon.library size={16} className="pointer-events-none absolute left-3.5 top-1/2 z-[1] -translate-y-1/2 text-fg-muted" />
    <input {...props} ref={state.anchor as React.RefObject<HTMLInputElement>} role="combobox" aria-autocomplete="list" aria-haspopup="listbox"
      aria-expanded={state.open} aria-controls={state.open ? state.id : undefined} aria-activedescendant={state.open && state.active >= 0 && state.active < choices.length ? `${state.id}-${state.active}` : undefined}
      value={value} onChange={(event) => { onValueChange(event.target.value); state.setActive(-1); state.setOpen(true); }}
      onFocus={() => { state.setActive(-1); state.setOpen(true); }} onClick={() => state.setOpen(true)} onBlur={(event) => { if (!state.control.current?.contains(event.relatedTarget as Node)) state.setOpen(false); }}
      onKeyDown={(event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault(); event.stopPropagation(); const direction = event.key === "ArrowDown" ? 1 : -1;
          state.setOpen(true); state.setActive(nextOption(choices, state.active, direction));
        } else if (event.key === "Escape" && state.open) { event.preventDefault(); event.stopPropagation(); state.setOpen(false); }
        else if (event.key === "Enter" && state.open && state.active >= 0 && choices[state.active]) { event.preventDefault(); event.stopPropagation(); choose(choices[state.active].value); }
        else if (event.key === "Tab") state.setOpen(false);
      }} className={cn("h-11 w-full rounded-xl border border-line-control bg-field pl-10 pr-10 text-[13px] text-fg outline-none placeholder:text-fg-muted hover:border-line-hover focus:border-line-selected focus:ring-4 focus:ring-accent/10 disabled:opacity-45", className, "pl-10 pr-10")} />
    <button type="button" aria-label="Show icon packs" tabIndex={-1} disabled={props.disabled} onPointerDown={(event) => { event.preventDefault(); event.stopPropagation(); }}
      onClick={() => { const next = !state.open; state.anchor.current?.focus(); state.setOpen(next); }}
      className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-fg-subtle hover:text-fg-accent"><Icon.chevronDown size={16} className={cn("transition-transform duration-150", state.open && "rotate-180")} /></button>
    <DropdownPanel state={state} options={choices} value={value} label="Icon packs" fallbackIcon={Icon.library} onChoose={choose} />
  </div>;
}
