# Changelog

## 0.1.0

- First version: selection, choropleth, palettes, labels, markers and screen reader actions.
- Info callout (`showCallout`), choropleth legend (`showLegend` + `MapLegend`), province search (`showSearch`), built-in marker icons (`MapMarkerIcon`) and an imperative controller (`controller`: select, drill, reset zoom, `zoomToProvince`).
- Province → municipality drill-down (`drillDown`): opens a province with its municipal polygons and the full municipality list. `MunicipalityMap`, `municipalityData`, `onMunicipalityPress`.
- Developer-controlled styling: `getProvinceStyle` and `getMunicipalityStyle`, on top of `colors` and `colorScale`.
- Smooth animations: selection color crossfade, animated zoom and double-tap to zoom, over pinch and pan.
