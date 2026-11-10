import type { Config } from "tailwindcss";
import defaultTheme from "tailwindcss/defaultTheme";

/**
 * Livecons 2.0 semantic colours. Values live in app/globals.css as --lc-* variables
 * (Light and Dark), mirroring the Blank_2.7 Theme tokens in the Livecons modes.
 * Use these names instead of raw palette classes (slate-*, cyan-*, white/…).
 */
const config: Config = {
  darkMode: ["selector", '[data-theme="dark"]'],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        app: "var(--lc-bg-app)",
        tile: { DEFAULT: "var(--lc-bg-tile)", hover: "var(--lc-bg-tile-hover)" },
        raised: "var(--lc-bg-raised)",
        field: "var(--lc-bg-field)",
        inverted: "var(--lc-bg-inverted)",
        track: "var(--lc-track)",
        fg: {
          DEFAULT: "var(--lc-text-primary)",
          muted: "var(--lc-text-secondary)",
          subtle: "var(--lc-text-tertiary)",
          accent: "var(--lc-text-accent)",
          "on-accent": "var(--lc-text-on-accent)",
          inverted: "var(--lc-text-inverted)",
        },
        line: {
          DEFAULT: "var(--lc-border-divider)",
          control: "var(--lc-border-control)",
          hover: "var(--lc-border-hover)",
          selected: "var(--lc-border-selected)",
        },
        accent: {
          DEFAULT: "rgb(var(--lc-accent-rgb) / <alpha-value>)",
          hover: "var(--lc-accent-hover)",
          subtle: "var(--lc-accent-subtle)",
        },
        success: "var(--lc-success)",
        warning: { DEFAULT: "var(--lc-warning)", subtle: "var(--lc-warning-subtle)" },
        danger: "var(--lc-danger)",
        info: "var(--lc-info)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", ...defaultTheme.fontFamily.sans],
        mono: ["var(--font-mono)", ...defaultTheme.fontFamily.mono],
      },
      borderRadius: {
        // Blank_2.7 Device › measurements/radius
        tile: "12px",
        panel: "16px",
        sheet: "24px",
      },
      boxShadow: {
        xs: "var(--lc-shadow-xs)",
        raised: "var(--lc-shadow-md)",
        thumb: "var(--lc-shadow-thumb)",
      },
      ringColor: {
        DEFAULT: "rgb(var(--lc-accent-rgb))",
      },
    },
  },
  plugins: [],
};
export default config;
