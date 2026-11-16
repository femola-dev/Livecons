import React from "react";
import { cn } from "@/lib/utils/cn";

/** Blank_2.7 › Button (Style Primary / Secondary / Ghost · Size sm / md · Rounded). */
export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "sm" | "md";

const base =
  "press inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium select-none " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-app " +
  "disabled:pointer-events-none disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-fg-on-accent hover:bg-accent-hover",
  secondary: "border border-line-control bg-app text-fg shadow-xs hover:border-line-hover hover:bg-tile",
  ghost: "text-fg-muted hover:bg-track hover:text-fg",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-10 px-4 text-sm",
};

const iconSizes: Record<ButtonSize, string> = {
  sm: "h-8 w-8",
  md: "h-10 w-10",
};

export function buttonClass({
  variant = "secondary",
  size = "md",
  iconOnly = false,
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; iconOnly?: boolean; className?: string } = {}) {
  return cn(base, variants[variant], iconOnly ? iconSizes[size] : sizes[size], className);
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Icon-only buttons need an aria-label; it is also shown as the tooltip. */
  iconOnly?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", iconOnly = false, className, type = "button", title, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      title={title ?? (iconOnly ? props["aria-label"] : undefined)}
      className={buttonClass({ variant, size, iconOnly, className })}
      {...props}
    />
  );
});
