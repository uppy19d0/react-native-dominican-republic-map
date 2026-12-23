import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import type { Province, ProvinceId } from "../data/provinces";
import type { Municipality } from "../data/municipalities";
import type { MapTheme } from "./theme";
import type { PaletteName } from "../rendering/palettes";

export type { Province, ProvinceId } from "../data/provinces";
export type { Municipality } from "../data/municipalities";

export interface MunicipalityDataValue {
  value?: number | string | null;
  label?: string;
  fill?: string;
  selectedFill?: string;
}
export type MunicipalityData = Record<string, MunicipalityDataValue>;

export interface MunicipalityMessages {
  back: string;
  instruction: string;
  missing: string;
}

export type MunicipalityStyleResolver = (
  municipality: Municipality,
  state: { selected: boolean; data?: MunicipalityDataValue },
) => { fill?: string; stroke?: string } | undefined;

export interface MunicipalityEvent {
  municipality: Municipality;
  province: Province;
  data?: MunicipalityDataValue;
}

export type SelectionMode = "none" | "single" | "multiple";

export interface ProvinceDataValue {
  /** Numeric values drive the choropleth. */
  value?: number | string | null;
  /** Read by screen readers instead of `value`. */
  label?: string;
  /** Base fill. Overrides the choropleth color. */
  fill?: string;
  pressedFill?: string;
  selectedFill?: string;
  disabledFill?: string;
  stroke?: string;
  disabled?: boolean;
  metadata?: Record<string, unknown>;
}

export type ProvinceData = Partial<Record<ProvinceId, ProvinceDataValue>>;

export interface MapColors {
  defaultFill: string;
  defaultStroke: string;
  pressedFill: string;
  selectedFill: string;
  disabledFill: string;
  markerFill: string;
  markerStroke: string;
  label: string;
}

export type MapMarkerIcon =
  | "dot"
  | "pin"
  | "car"
  | "pickup"
  | "truck"
  | "people"
  | "building"
  | "hospital"
  | "school"
  | "shield"
  | "warning";

export interface MapMarker {
  id: string;
  /** Position in the map's viewBox, the same space the web package uses. */
  x: number;
  y: number;
  label?: string;
  color?: string;
  /** Radius in viewBox units. Defaults to 7. */
  size?: number;
  /** Built-in glyph. Defaults to "dot". */
  icon?: MapMarkerIcon;
  provinceId?: ProvinceId;
  metadata?: Record<string, unknown>;
}

/** Imperative handle: pass `controller={ref}` and call these from your code. */
export interface MapController {
  selectProvince(id: ProvinceId): void;
  setSelection(ids: ProvinceId[]): void;
  clearSelection(): void;
  /** Open a province's municipality detail (needs `drillDown`). */
  openProvince(id: ProvinceId): void;
  /** Close the municipality detail. */
  close(): void;
  resetZoom(): void;
  /** Animate the zoom to fit a province. */
  zoomToProvince(id: ProvinceId): void;
}

export interface MapMessages {
  zoomIn: string;
  zoomOut: string;
  resetZoom: string;
}

export interface ProvinceState {
  pressed: boolean;
  selected: boolean;
  disabled: boolean;
  data?: ProvinceDataValue;
}

export interface ProvinceStyle {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
}

export interface ProvinceEvent {
  province: Province;
  data?: ProvinceDataValue;
}

export interface DominicanRepublicMapProps {
  /** Container style. Defaults to full width with the map's aspect ratio. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** Name announced by screen readers. */
  accessibilityLabel?: string;

  /** Overall visual theme (chrome, background, default fills). Defaults to the
   * light preset. Use `MAP_THEME_DARK`, or spread a preset to brand it. */
  theme?: MapTheme;
  /** Named built-in scale (e.g. "amber") or a custom scale, used when
   * `colorScale` is not set. */
  palette?: PaletteName | readonly string[];
  data?: ProvinceData;
  /** Low-level color overrides. When omitted, derived from `theme`. */
  colors?: Partial<MapColors>;
  /** Hex colors, low to high. Overrides the theme's scale and `palette`. */
  colorScale?: readonly string[];
  valueMin?: number;
  valueMax?: number;
  strokeWidth?: number;
  showLabels?: boolean;
  /** Animate fill and zoom changes. Defaults to true. */
  animated?: boolean;
  /** Open a province detail with its municipalities on selection. */
  drillDown?: boolean;
  /** Controlled province detail; null shows the country. */
  focusedProvince?: ProvinceId | null;
  onFocusedProvinceChange?: (provinceId: ProvinceId | null) => void;
  /** Application data keyed by municipality id (DO-25-01). */
  municipalityData?: MunicipalityData;
  municipalityMessages?: Partial<MunicipalityMessages>;
  onMunicipalityPress?: (event: MunicipalityEvent) => void;
  /** Style resolver for municipalities in the detail view. */
  getMunicipalityStyle?: MunicipalityStyleResolver;

  /** Show a floating info card when a province or marker is tapped. Default true. */
  showCallout?: boolean;
  /** Show a choropleth legend overlay (needs numeric data). Default false. */
  showLegend?: boolean;
  legendTitle?: string;
  /** Show a search box that filters provinces by name. Default false. */
  showSearch?: boolean;
  searchPlaceholder?: string;
  /** Imperative controller: `const ref = useRef<MapController>(null)`. */
  controller?: { current: MapController | null };

  getProvinceStyle?: (
    province: Province,
    state: ProvinceState,
  ) => ProvinceStyle | undefined;

  /** Defaults to `single`. */
  selectionMode?: SelectionMode;
  /** Controlled selection. */
  selectedProvinces?: readonly ProvinceId[];
  defaultSelectedProvinces?: readonly ProvinceId[];
  disabledProvinces?: readonly ProvinceId[];
  onSelectionChange?: (selected: ProvinceId[]) => void;
  onProvincePress?: (event: ProvinceEvent) => void;
  onProvinceLongPress?: (event: ProvinceEvent) => void;

  markers?: readonly MapMarker[];
  /** Return react-native-svg elements centered on 0,0. */
  renderMarker?: (marker: MapMarker) => ReactNode;
  onMarkerPress?: (marker: MapMarker) => void;

  /** Pinch zoom, and pan once zoomed in. Defaults to true. */
  enableZoom?: boolean;
  showZoomControls?: boolean;
  /** Defaults to 8. */
  maxScale?: number;
  messages?: Partial<MapMessages>;
}
