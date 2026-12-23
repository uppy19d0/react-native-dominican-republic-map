import { PROVINCES, type ProvinceId } from "../data/provinces";
import type { ProvinceData } from "../models/types";

/** Built-in sequential color scales (low → high), selectable by name. */
export const MAP_PALETTES = {
  blue: ["#dbeafe", "#93c5fd", "#3b82f6", "#1d4ed8", "#1e3a8a"],
  teal: ["#ccfbf1", "#5eead4", "#14b8a6", "#0f766e", "#134e4a"],
  green: ["#dcfce7", "#86efac", "#22c55e", "#15803d", "#14532d"],
  amber: ["#fef3c7", "#fcd34d", "#f59e0b", "#b45309", "#78350f"],
  rose: ["#ffe4e6", "#fda4af", "#f43f5e", "#be123c", "#881337"],
  purple: ["#f3e8ff", "#d8b4fe", "#a855f7", "#7e22ce", "#581c87"],
  indigo: ["#e0e7ff", "#a5b4fc", "#6366f1", "#4338ca", "#312e81"],
  slate: ["#f1f5f9", "#cbd5e1", "#94a3b8", "#475569", "#1e293b"],
} as const satisfies Record<string, readonly string[]>;

export type PaletteName = keyof typeof MAP_PALETTES;

/** Resolve a palette name (or a custom scale) to a color scale. */
export function resolvePalette(
  palette: PaletteName | readonly string[] | undefined,
): readonly string[] | undefined {
  if (!palette) return undefined;
  return Array.isArray(palette) ? palette : MAP_PALETTES[palette as PaletteName];
}

/**
 * Build per-province color data from a region → color map. Regions use the
 * `region` field of {@link PROVINCES} (e.g. "Cibao Norte", "Ozama"). Provinces
 * whose region is not in the map are left untouched.
 */
export function colorByRegion(
  regionColors: Record<string, string>,
): ProvinceData {
  const out: Partial<Record<ProvinceId, { fill: string }>> = {};
  for (const province of PROVINCES) {
    const color = regionColors[province.region];
    if (color) out[province.id] = { fill: color };
  }
  return out;
}
