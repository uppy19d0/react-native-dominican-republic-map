# Changelog

## 0.3.1

- Add the demo GIF to the README (shown on npm).

## 0.3.0

- Named palettes (`MAP_PALETTES`: blue, teal, green, amber, rose, purple, indigo, slate) selectable via the new `palette` prop.
- `colorByRegion(regionColors)` builds per-province fills from a region → color map.
- The theme object (`MapTheme`) is unchanged; these add quick, consistent color options on top of it.

## 0.2.0

- New `MapTheme` with `MAP_THEME_LIGHT` and `MAP_THEME_DARK` presets, passed as `theme`. One value styles the whole UI (background gradient, search, zoom, legend, callout, markers) and the default province fills and choropleth scale. `themeColors()` bridges a theme into `MapColors`; `colors`, `colorScale`, `getProvinceStyle` and `getMunicipalityStyle` still override it.
- Redesigned chrome: the callout is now a bottom sheet with a grab handle and a metric bar; zoom controls are one grouped pill with dividers and a shadow; the legend uses an SVG gradient with min/mid/max ticks; the search box has a leading icon and a clear button; markers cast a soft shadow and the selected province gets a glow in dark themes.
- `MunicipalityMap` follows the theme (light/dark) and highlights the selected municipality.
- Reorganized into a layered architecture (`models/`, `data/`, `geography/`, `rendering/`, `widgets/`); the public API is unchanged.
- Added a committed `package-lock.json` so `npm ci` and the publish pipeline run reproducibly, and fixed latent type errors the lockfile-less CI had never exercised.

## 0.1.0

- First version: selection, choropleth, palettes, labels, markers and screen reader actions.
- Info callout (`showCallout`), choropleth legend (`showLegend` + `MapLegend`), province search (`showSearch`), built-in marker icons (`MapMarkerIcon`) and an imperative controller (`controller`: select, drill, reset zoom, `zoomToProvince`).
- Province → municipality drill-down (`drillDown`): opens a province with its municipal polygons and the full municipality list. `MunicipalityMap`, `municipalityData`, `onMunicipalityPress`.
- Developer-controlled styling: `getProvinceStyle` and `getMunicipalityStyle`, on top of `colors` and `colorScale`.
- Smooth animations: selection color crossfade, animated zoom and double-tap to zoom, over pinch and pan.
