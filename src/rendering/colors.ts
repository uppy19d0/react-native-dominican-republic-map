import type { ProvinceId } from "../data/provinces";
import type {
  MapColors,
  ProvinceData,
  ProvinceDataValue,
  SelectionMode,
} from "../models/types";

export interface DataDomain {
  min: number;
  max: number;
}

export const DEFAULT_COLOR_SCALE: readonly string[] = [
  "#dbeafe",
  "#93c5fd",
  "#3b82f6",
  "#1d4ed8",
  "#1e3a8a",
];

export const DEFAULT_COLORS: MapColors = {
  defaultFill: "#c7dff5",
  defaultStroke: "#0f172a",
  pressedFill: "#60a5fa",
  selectedFill: "#2563eb",
  disabledFill: "#e2e8f0",
  markerFill: "#ef4444",
  markerStroke: "#ffffff",
  label: "#0f172a",
};

export function getDataDomain(
  data: ProvinceData | undefined,
  valueMin?: number,
  valueMax?: number,
): DataDomain | null {
  const values = Object.values(data ?? {})
    .map((entry) => entry?.value)
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  const min = valueMin ?? Math.min(...values);
  const max = valueMax ?? Math.max(...values);
  return Number.isFinite(min) && Number.isFinite(max) ? { min, max } : null;
}

function parseHex(color: string): [number, number, number] | null {
  let hex = color.trim().replace(/^#/, "");
  if (hex.length === 3) hex = hex.replace(/./g, "$&$&");
  if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
  const value = Number.parseInt(hex, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** Mix two colors. Named colors cannot be mixed, so it snaps to the nearer one. */
export function blendColors(from: string, to: string, t: number): string {
  const a = parseHex(from);
  const b = parseHex(to);
  if (!a || !b) return t < 0.5 ? from : to;
  const mix = a.map((channel, i) => Math.round(channel + ((b[i] ?? channel) - channel) * t));
  return `#${mix.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

export function interpolateColor(
  value: number,
  { min, max }: DataDomain,
  scale: readonly string[],
): string {
  const last = scale[scale.length - 1];
  if (last === undefined) return "#94a3b8";
  if (scale.length === 1 || max === min) return last;
  const t = Math.min(1, Math.max(0, (value - min) / (max - min)));
  const position = t * (scale.length - 1);
  const index = Math.floor(position);
  const from = scale[index] ?? last;
  const to = scale[index + 1] ?? last;
  const a = parseHex(from);
  const b = parseHex(to);
  // Named colors cannot be mixed: use the closest step instead.
  if (!a || !b) return position - index < 0.5 ? from : to;
  const mixed = a.map((channel, i) =>
    Math.round(channel + ((b[i] ?? channel) - channel) * (position - index)),
  );
  return `#${mixed.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

/** Priority: disabled, selected, pressed, own fill, choropleth, default. */
export function resolveProvinceFill(options: {
  data?: ProvinceDataValue;
  domain: DataDomain | null;
  colorScale: readonly string[];
  colors: MapColors;
  pressed: boolean;
  selected: boolean;
  disabled: boolean;
}): string {
  const { data, domain, colors } = options;
  if (options.disabled) return data?.disabledFill ?? colors.disabledFill;
  if (options.selected) return data?.selectedFill ?? colors.selectedFill;
  if (options.pressed) return data?.pressedFill ?? colors.pressedFill;
  if (data?.fill) return data.fill;
  if (domain && typeof data?.value === "number" && Number.isFinite(data.value)) {
    return interpolateColor(data.value, domain, options.colorScale);
  }
  return colors.defaultFill;
}

export function toggleSelection(
  current: readonly ProvinceId[],
  id: ProvinceId,
  mode: SelectionMode,
): ProvinceId[] {
  if (mode === "none") return [...current];
  const selected = current.includes(id);
  if (mode === "single") return selected ? [] : [id];
  return selected ? current.filter((item) => item !== id) : [...current, id];
}
