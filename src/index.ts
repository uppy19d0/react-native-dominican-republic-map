export { DominicanRepublicMap } from "./widgets/dominican-republic-map";
export { MunicipalityMap } from "./widgets/municipality-map";
export type { MunicipalityMapProps } from "./widgets/municipality-map";
export { MapLegend } from "./widgets/map-legend";
export type { MapLegendProps } from "./widgets/map-legend";
export { MarkerIcon } from "./rendering/marker-icon";
export {
  MAP_HEIGHT,
  MAP_NAME,
  MAP_NAME_ES,
  MAP_VIEW_BOX,
  MAP_WIDTH,
  PROVINCES,
} from "./data/provinces";
export {
  findProvinceByName,
  getProvince,
  getProvincesByRegion,
  isProvinceId,
  normalizeProvinceSearch,
  PROVINCE_IDS,
  REGIONS,
} from "./geography/provinces";
export {
  getBoundaryAttribution,
  getMissingMunicipalities,
  getMunicipality,
  getMunicipalityViewBox,
  getProvinceBoundaries,
  getProvinceMainMunicipality,
  getProvinceMunicipalities,
  isMunicipalityId,
} from "./geography/municipalities";
export { MUNICIPALITIES } from "./data/municipalities";
export type { Municipality, MunicipalityBoundary } from "./geography/municipalities";
export {
  DEFAULT_COLOR_SCALE,
  DEFAULT_COLORS,
  getDataDomain,
  interpolateColor,
  resolveProvinceFill,
  toggleSelection,
} from "./rendering/colors";
export type { DataDomain } from "./rendering/colors";
export {
  MAP_THEME_DARK,
  MAP_THEME_LIGHT,
  themeColors,
} from "./models/theme";
export type { MapTheme } from "./models/theme";
export { MAP_PALETTES, colorByRegion, resolvePalette } from "./rendering/palettes";
export type { PaletteName } from "./rendering/palettes";
export type {
  DominicanRepublicMapProps,
  MapColors,
  MapController,
  MapMarker,
  MapMarkerIcon,
  MapMessages,
  MunicipalityData,
  MunicipalityDataValue,
  MunicipalityEvent,
  MunicipalityMessages,
  MunicipalityStyleResolver,
  Province,
  ProvinceData,
  ProvinceDataValue,
  ProvinceEvent,
  ProvinceId,
  ProvinceState,
  ProvinceStyle,
  SelectionMode,
} from "./models/types";
