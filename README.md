# react-native-dominican-republic-map

Interactive map of the 32 provinces of the Dominican Republic for React Native and
Expo. Native SVG, no WebView. Written in TypeScript.

Mapa interactivo de las 32 provincias de la República Dominicana para React Native y Expo.

![Demo](https://raw.githubusercontent.com/uppy19d0/react-native-dominican-republic-map/main/assets/demo.gif)

## Install

```sh
# Expo
npx expo install react-native-svg
npm install react-native-dominican-republic-map

# React Native CLI
npm install react-native-dominican-republic-map react-native-svg
npx pod-install
```

`react-native-svg` is the only native dependency. Gestures use React Native's own
`PanResponder`.

## Usage

```tsx
import { useState } from "react";
import {
  DominicanRepublicMap,
  type ProvinceId,
} from "react-native-dominican-republic-map";

export function MapScreen() {
  const [selected, setSelected] = useState<ProvinceId[]>([]);

  return (
    <DominicanRepublicMap
      showLabels
      selectionMode="multiple"
      selectedProvinces={selected}
      onSelectionChange={setSelected}
      data={{
        "DO-01": { value: 90, label: "90 proyectos" },
        "DO-25": { value: 40 },
        "DO-02": { disabled: true },
      }}
      onProvincePress={({ province }) => console.log(province.name)}
    />
  );
}
```

A full screen is in [`example/App.tsx`](https://github.com/uppy19d0/react-native-dominican-republic-map/blob/main/example/App.tsx).

## Theming

Pass a `theme` for a cohesive, professional look. Two presets are provided, and
`colors` / `colorScale` / `getProvinceStyle` still override the theme per
province.

```tsx
import {
  DominicanRepublicMap,
  MAP_THEME_DARK,
  MAP_THEME_LIGHT,
} from "react-native-dominican-republic-map";

<DominicanRepublicMap theme={MAP_THEME_DARK} data={data} showLegend showSearch />;

// Brand it by spreading a preset:
const brand = {
  ...MAP_THEME_LIGHT,
  accent: "#047857",
  colorScale: ["#d1fae5", "#10b981", "#065f46"],
};
```

The theme drives the background, the bottom-sheet callout, the zoom pill, the
legend, the search box and marker colors, plus the default province fills.

## Props

| Prop | Default | Purpose |
| --- | --- | --- |
| `theme` | light | `MapTheme` preset (`MAP_THEME_LIGHT` / `MAP_THEME_DARK`) that styles the whole UI |
| `data` | | Value, fills, `disabled` and label by province id |
| `colorScale`, `valueMin`, `valueMax` | theme scale | Choropleth colors for numeric values (override the theme) |
| `colors` | | Low-level palette override |
| `getProvinceStyle` | | Style per province and state |
| `selectionMode` | `"single"` | `none`, `single` or `multiple` |
| `selectedProvinces`, `defaultSelectedProvinces` | | Controlled or initial selection |
| `disabledProvinces` | | Ids that cannot be pressed |
| `onSelectionChange`, `onProvincePress`, `onProvinceLongPress` | | Province events |
| `markers`, `renderMarker`, `onMarkerPress` | | Points in map coordinates |
| `showLabels` | `false` | Province abbreviations |
| `animated` | `true` | Crossfade colors and animate zoom |
| `showCallout` | `true` | Info card on tap |
| `showLegend`, `legendTitle` | | Choropleth legend overlay |
| `showSearch`, `searchPlaceholder` | | Search provinces by name |
| `controller` | | Ref with select, zoomToProvince, resetZoom |
| markers' `icon` | | Built-in `MapMarkerIcon` (pin, hospital, school…) |
| `drillDown` | `false` | Open a province's municipalities on tap |
| `municipalityData`, `onMunicipalityPress` | | Values by municipality id, and the tap event |
| `getProvinceStyle`, `getMunicipalityStyle` | | Resolvers to fully control the look |
| `enableZoom`, `showZoomControls`, `maxScale` | `true`, `true`, `8` | Pinch, pan, double-tap and buttons |
| `messages`, `accessibilityLabel` | Spanish | Accessible texts |
| `style`, `testID`, `strokeWidth` | | Container and outline |

Fill priority: disabled, selected, pressed, per-province `fill`, choropleth, default.

At scale 1 a one-finger drag is left to the parent, so the map works inside a
`ScrollView`. VoiceOver and TalkBack list the provinces as actions of the map.

Helpers: `PROVINCES`, `getProvince`, `findProvinceByName` (ignores accents and case),
`getProvincesByRegion`, `REGIONS`, `isProvinceId`.

Municipalities (`drillDown`): tapping a province opens its municipal polygons and the
full list, sharing ids with
[dominican-republic-geodata](https://github.com/uppy19d0/dominican-republic-geodata).
Peravia uses its attributed HDX supplement; a few municipalities appear in the list only.

Not included: custom GeoJSON, built-in popups and marker icons.

## Related packages

- [dominican-republic-map](https://github.com/uppy19d0/library-dominican-republic-map): React and Web Components. Source of the province geometry.
- [dominican_republic_map](https://github.com/uppy19d0/flutter-dominican-republic-map): Flutter.

## Development

```sh
npm install
npm run typecheck && npm test && npm run build
```

`src/data/provinces.ts` is generated. To update it, with the web repository cloned next
to this one:

```sh
npm run sync-data -- ../library-dominican-republic-map ../dominican-republic-geodata
```

Release steps are in [RELEASING.md](https://github.com/uppy19d0/react-native-dominican-republic-map/blob/main/RELEASING.md).

## License

MIT © Luis Aneuris Tavarez De Jesus
