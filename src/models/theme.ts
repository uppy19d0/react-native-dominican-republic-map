import type { MapColors } from "./types";

/**
 * A complete visual theme for the map and its chrome (search, zoom, legend,
 * bottom-sheet callout, background and markers) plus the default province fills
 * and choropleth scale. Pass `theme={MAP_THEME_DARK}` for the dark preset, or
 * spread a preset to brand it.
 *
 * The developer can still override any look through `colors`, `colorScale`,
 * `getProvinceStyle` and `getMunicipalityStyle`; those win over the theme.
 */
export interface MapTheme {
  brightness: "light" | "dark";
  /** Solid color behind the map. */
  background: string;
  /** Vertical gradient behind the map (two colors). Empty uses `background`. */
  backgroundGradient: readonly string[];
  /** Card color for search, zoom, legend and the callout sheet. */
  surface: string;
  onSurface: string;
  onSurfaceMuted: string;
  border: string;
  /** Accent for selection, the metric bar and focus. */
  accent: string;
  /** Halo drawn around the selected province (mainly dark themes). */
  accentGlow: string;
  /** Sequential choropleth scale (low → high). */
  colorScale: readonly string[];
  emptyFill: string;
  pressedFill: string;
  disabledFill: string;
  provinceStroke: string;
  selectedStroke: string;
  markerFill: string;
  markerStroke: string;
  label: string;
  /** Corner radius of the map surface. */
  radius: number;
  /** Shadow strength under chrome cards (React Native elevation). */
  elevation: number;
}

/** Bridges a theme into the lower-level {@link MapColors} the painter consumes. */
export function themeColors(theme: MapTheme): MapColors {
  return {
    defaultFill: theme.emptyFill,
    defaultStroke: theme.provinceStroke,
    pressedFill: theme.pressedFill,
    selectedFill: theme.accent,
    disabledFill: theme.disabledFill,
    markerFill: theme.markerFill,
    markerStroke: theme.markerStroke,
    label: theme.label,
  };
}

/** Clean light theme with an indigo accent. */
export const MAP_THEME_LIGHT: MapTheme = {
  brightness: "light",
  background: "#edf2fb",
  backgroundGradient: ["#f1f6ff", "#e8eefb"],
  surface: "#ffffff",
  onSurface: "#0f172a",
  onSurfaceMuted: "#64748b",
  border: "#e2e8f0",
  accent: "#4f46e5",
  accentGlow: "transparent",
  colorScale: ["#e8edff", "#c7d2fe", "#9aa6fb", "#5b54e0", "#312e81"],
  emptyFill: "#eef2ff",
  pressedFill: "#c7d2fe",
  disabledFill: "#e2e8f0",
  provinceStroke: "#ffffff",
  selectedStroke: "#ffffff",
  markerFill: "#f43f5e",
  markerStroke: "#ffffff",
  label: "#334155",
  radius: 20,
  elevation: 6,
};

/** Dark "dashboard" theme with a cyan accent and a glow on selection. */
export const MAP_THEME_DARK: MapTheme = {
  brightness: "dark",
  background: "#0b1220",
  backgroundGradient: ["#12233b", "#0b1220"],
  surface: "#16222f",
  onSurface: "#e2e8f0",
  onSurfaceMuted: "#94a3b8",
  border: "#24324a",
  accent: "#22d3ee",
  accentGlow: "rgba(34,211,238,0.5)",
  colorScale: ["#0e2a3a", "#115e75", "#0e9bb0", "#22d3ee", "#a5f3fc"],
  emptyFill: "#132033",
  pressedFill: "#1c2e45",
  disabledFill: "#1e293b",
  provinceStroke: "#0b1220",
  selectedStroke: "#a5f3fc",
  markerFill: "#f43f5e",
  markerStroke: "#ffffff",
  label: "#cbd5e1",
  radius: 20,
  elevation: 10,
};
