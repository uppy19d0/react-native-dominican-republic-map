import { useEffect, useMemo, useRef, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Svg, { Circle, G, Line, Path, Text as SvgText } from "react-native-svg";
import {
  getDataDomain,
  resolveProvinceFill,
  toggleSelection,
} from "../rendering/colors";
import {
  MAP_HEIGHT,
  MAP_NAME_ES,
  MAP_WIDTH,
  PROVINCES,
  type Province,
  type ProvinceId,
} from "../data/provinces";
import { MAP_THEME_LIGHT, themeColors } from "../models/theme";
import { resolvePalette } from "../rendering/palettes";
import { AnimatedFillPath } from "./animated-fill-path";
import { MapLegend } from "./map-legend";
import { MarkerIcon } from "../rendering/marker-icon";
import { MunicipalityMap } from "./municipality-map";
import {
  findProvinceByName,
  getProvince,
  normalizeProvinceSearch,
} from "../geography/provinces";
import { getProvinceMunicipalities } from "../geography/municipalities";
import type { DominicanRepublicMapProps, MapMessages } from "../models/types";
import { ZoomableSvg, type ZoomApi } from "./zoomable-svg";

const DEFAULT_MESSAGES: MapMessages = {
  zoomIn: "Acercar",
  zoomOut: "Alejar",
  resetZoom: "Restablecer zoom",
};
const MIN_MARKER_TARGET = 14;

interface Callout {
  title: string;
  subtitle?: string;
  value?: string;
  /** 0..1 position of the value in the data domain, for the metric bar. */
  fraction?: number;
}

/** A small magnifier glyph for the search field. */
function SearchIcon({ color }: { color: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24">
      <Circle cx={11} cy={11} r={7} stroke={color} strokeWidth={2.2} fill="none" />
      <Line x1={16.2} y1={16.2} x2={21} y2={21} stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

export function DominicanRepublicMap({
  style,
  testID,
  accessibilityLabel = `Mapa de ${MAP_NAME_ES}`,
  theme: themeProp,
  palette,
  data,
  colors: colorOverrides,
  colorScale,
  valueMin,
  valueMax,
  strokeWidth = 0.9,
  showLabels = false,
  animated = true,
  drillDown = false,
  focusedProvince,
  onFocusedProvinceChange,
  municipalityData,
  municipalityMessages,
  onMunicipalityPress,
  getMunicipalityStyle,
  getProvinceStyle,
  selectionMode = "single",
  selectedProvinces,
  defaultSelectedProvinces = [],
  disabledProvinces = [],
  onSelectionChange,
  onProvincePress,
  onProvinceLongPress,
  markers = [],
  renderMarker,
  onMarkerPress,
  enableZoom = true,
  showZoomControls = true,
  maxScale = 8,
  messages,
  showCallout = true,
  showLegend = false,
  legendTitle,
  showSearch = false,
  searchPlaceholder = "Buscar provincia…",
  controller,
}: DominicanRepublicMapProps) {
  const [ownSelection, setOwnSelection] = useState<readonly ProvinceId[]>(
    defaultSelectedProvinces,
  );
  const [pressedId, setPressedId] = useState<ProvinceId | null>(null);
  const [ownFocused, setOwnFocused] = useState<ProvinceId | null>(null);
  const [callout, setCallout] = useState<Callout | null>(null);
  const [query, setQuery] = useState("");
  const zoomApi = useRef<ZoomApi | null>(null);

  const theme = themeProp ?? MAP_THEME_LIGHT;
  const focused = focusedProvince === undefined ? ownFocused : focusedProvince;
  const setFocused = (id: ProvinceId | null) => {
    if (focusedProvince === undefined) setOwnFocused(id);
    onFocusedProvinceChange?.(id);
  };
  const selected = selectedProvinces ?? ownSelection;
  const colors = { ...themeColors(theme), ...colorOverrides };
  const scale = colorScale?.length
    ? colorScale
    : resolvePalette(palette) ?? theme.colorScale;
  const domain = useMemo(
    () => getDataDomain(data, valueMin, valueMax),
    [data, valueMin, valueMax],
  );

  const isDisabled = (id: ProvinceId) =>
    disabledProvinces.includes(id) || Boolean(data?.[id]?.disabled);

  const setSelectionTo = (next: ProvinceId[]) => {
    if (!selectedProvinces) setOwnSelection(next);
    onSelectionChange?.(next);
  };

  const calloutFor = (province: Province): Callout => {
    const entry = data?.[province.id];
    const count = getProvinceMunicipalities(province.id).length;
    const subtitle = count > 0 ? `${province.region} · ${count} municipios` : province.region;
    const numeric = typeof entry?.value === "number" ? entry.value : undefined;
    const fraction =
      numeric != null && domain && domain.max > domain.min
        ? Math.min(1, Math.max(0, (numeric - domain.min) / (domain.max - domain.min)))
        : undefined;
    return {
      title: province.name,
      subtitle,
      value: entry?.label ?? (entry?.value != null ? String(entry.value) : undefined),
      fraction,
    };
  };

  const activate = (province: Province) => {
    if (isDisabled(province.id)) return;
    if (selectionMode !== "none") {
      setSelectionTo(toggleSelection(selected, province.id, selectionMode));
    }
    onProvincePress?.({ province, data: data?.[province.id] });
    if (drillDown) {
      setFocused(province.id);
    } else if (showCallout) {
      setCallout(calloutFor(province));
    }
  };

  // Imperative controller for host code: selection, drill-down and zoom.
  useEffect(() => {
    if (!controller) return;
    controller.current = {
      selectProvince: (id) => setSelectionTo([id]),
      setSelection: (ids) => setSelectionTo(ids),
      clearSelection: () => setSelectionTo([]),
      openProvince: (id) => setFocused(id),
      close: () => setFocused(null),
      resetZoom: () => zoomApi.current?.reset(),
      zoomToProvince: (id) => {
        const province = getProvince(id);
        if (province) zoomApi.current?.zoomToBounds(province.bounds);
      },
    };
    return () => {
      controller.current = null;
    };
  });

  // SVG shapes are not reachable by VoiceOver/TalkBack. The map is a single
  // element whose actions menu lists every enabled province.
  const accessibilityActions = PROVINCES.filter((p) => !isDisabled(p.id)).map(
    (province) => {
      const entry = data?.[province.id];
      const detail = entry?.label ?? entry?.value;
      return {
        name: province.id,
        label: detail == null ? province.name : `${province.name}: ${detail}`,
      };
    },
  );
  const selectedNames = selected
    .map((id) => getProvince(id)?.name)
    .filter(Boolean)
    .join(", ");

  const matches =
    showSearch && query.trim()
      ? PROVINCES.filter((p) => {
          const q = normalizeProvinceSearch(query);
          return (
            normalizeProvinceSearch(p.name).includes(q) ||
            normalizeProvinceSearch(p.capital).includes(q)
          );
        }).slice(0, 6)
      : [];

  if (drillDown && focused) {
    const province = getProvince(focused);
    if (province) {
      return (
        <MunicipalityMap
          style={[styles.container, { backgroundColor: theme.background, borderRadius: theme.radius }, style]}
          province={province}
          data={municipalityData}
          colors={colorOverrides}
          theme={theme}
          getMunicipalityStyle={getMunicipalityStyle}
          animated={animated}
          messages={municipalityMessages}
          onBack={() => setFocused(null)}
          onMunicipalityPress={(municipality) =>
            onMunicipalityPress?.({
              municipality,
              province,
              data: municipalityData?.[municipality.id],
            })
          }
        />
      );
    }
  }

  const showGlow = theme.accentGlow !== "transparent";

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.background, borderRadius: theme.radius },
        style,
      ]}
      testID={testID}
    >
      <ZoomableSvg
        animated={animated}
        apiRef={zoomApi}
        theme={theme}
        accessibility={{
          accessible: true,
          accessibilityRole: "image",
          accessibilityLabel,
          accessibilityValue: selectedNames ? { text: selectedNames } : undefined,
          accessibilityActions,
          onAccessibilityAction: (event) => {
            const province = getProvince(event.nativeEvent.actionName);
            if (province) activate(province);
          },
        }}
        enabled={enableZoom}
        showControls={showZoomControls}
        maxScale={maxScale}
        messages={{ ...DEFAULT_MESSAGES, ...messages }}
      >
        {PROVINCES.map((province) => {
          const entry = data?.[province.id];
          const isSelected = selected.includes(province.id);
          const state = {
            pressed: pressedId === province.id,
            selected: isSelected,
            disabled: isDisabled(province.id),
            data: entry,
          };
          const custom = getProvinceStyle?.(province, state);
          const stroke =
            custom?.stroke ??
            (isSelected ? theme.selectedStroke : entry?.stroke ?? colors.defaultStroke);
          const sWidth =
            custom?.strokeWidth ??
            (isSelected ? Math.max(strokeWidth * 2, 1.4) : strokeWidth);
          const fillPath = (
            <AnimatedFillPath
              key={province.id}
              testID={province.id}
              d={province.path}
              fill={
                custom?.fill ??
                resolveProvinceFill({ ...state, domain, colorScale: scale, colors })
              }
              stroke={stroke}
              strokeWidth={sWidth}
              opacity={custom?.opacity}
              disabled={state.disabled}
              onPress={() => activate(province)}
              onLongPress={
                onProvinceLongPress && !state.disabled
                  ? () => onProvinceLongPress({ province, data: entry })
                  : undefined
              }
              onPressIn={() => {
                if (!state.disabled) setPressedId(province.id);
              }}
              onPressOut={() => setPressedId(null)}
              animated={animated}
            />
          );
          if (isSelected && showGlow && !custom) {
            return (
              <G key={province.id}>
                <Path
                  d={province.path}
                  fill="none"
                  stroke={theme.accentGlow}
                  strokeWidth={Math.max(strokeWidth * 3, 2.5)}
                  strokeLinejoin="round"
                />
                {fillPath}
              </G>
            );
          }
          return fillPath;
        })}

        {showLabels
          ? PROVINCES.map((province) => (
              <SvgText
                key={province.id}
                x={province.labelX}
                // Baseline offset: alignmentBaseline differs between platforms.
                y={province.labelY + 4}
                fill={theme.label}
                fontSize={11}
                fontWeight="700"
                textAnchor="middle"
                onPress={() => activate(province)}
              >
                {province.abbr}
              </SvgText>
            ))
          : null}

        {markers.map((marker) => (
          <G key={marker.id} transform={`translate(${marker.x} ${marker.y})`}>
            {renderMarker ? (
              renderMarker(marker)
            ) : (
              <MarkerIcon
                icon={marker.icon}
                size={marker.size}
                fill={marker.color ?? colors.markerFill}
                stroke={colors.markerStroke}
                shadow={theme.elevation > 0}
              />
            )}
            {onMarkerPress || showCallout ? (
              <Circle
                testID={`marker-${marker.id}`}
                r={Math.max(marker.size ?? 7, MIN_MARKER_TARGET)}
                fill="#000000"
                fillOpacity={0}
                onPress={() => {
                  onMarkerPress?.(marker);
                  if (showCallout) {
                    const province = marker.provinceId
                      ? getProvince(marker.provinceId)
                      : undefined;
                    setCallout({ title: marker.label ?? marker.id, subtitle: province?.name });
                  }
                }}
              />
            ) : null}
          </G>
        ))}
      </ZoomableSvg>

      {showSearch ? (
        <View style={styles.search} pointerEvents="box-none">
          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                shadowColor: "#0f172a",
                shadowOpacity: 0.14,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 4 },
                elevation: theme.elevation,
              },
            ]}
          >
            <SearchIcon color={theme.onSurfaceMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={searchPlaceholder}
              placeholderTextColor={theme.onSurfaceMuted}
              style={[styles.searchInput, { color: theme.onSurface }]}
              returnKeyType="search"
              onSubmitEditing={() => {
                const found = findProvinceByName(query);
                if (found) {
                  activate(found);
                  zoomApi.current?.zoomToBounds(found.bounds);
                  setQuery("");
                }
              }}
            />
            {query.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Limpiar búsqueda"
                hitSlop={8}
                onPress={() => setQuery("")}
              >
                <Text style={{ color: theme.onSurfaceMuted, fontSize: 14 }}>✕</Text>
              </Pressable>
            ) : null}
          </View>
          {matches.length > 0 ? (
            <View
              style={[
                styles.results,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              {matches.map((province) => (
                <Pressable
                  key={province.id}
                  accessibilityRole="button"
                  style={styles.result}
                  onPress={() => {
                    activate(province);
                    zoomApi.current?.zoomToBounds(province.bounds);
                    setQuery("");
                  }}
                >
                  <Text style={[styles.resultText, { color: theme.onSurface }]}>
                    {province.name}
                  </Text>
                  <Text style={[styles.resultMeta, { color: theme.onSurfaceMuted }]}>
                    {province.region}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {showLegend && domain ? (
        <View
          style={[styles.legend, { bottom: showCallout && callout ? 128 : 10 }]}
          pointerEvents="none"
        >
          <MapLegend
            colorScale={scale}
            min={domain.min}
            max={domain.max}
            title={legendTitle}
            theme={theme}
          />
        </View>
      ) : null}

      {showCallout && callout ? (
        <View
          style={[
            styles.callout,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              shadowColor: "#0f172a",
              shadowOpacity: 0.2,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: -4 },
              elevation: theme.elevation + 2,
            },
          ]}
        >
          <View style={[styles.grab, { backgroundColor: theme.border }]} />
          <View style={styles.calloutRow}>
            <View style={styles.calloutBody}>
              <Text style={[styles.calloutTitle, { color: theme.onSurface }]}>
                {callout.title}
              </Text>
              {callout.subtitle ? (
                <Text style={[styles.calloutSubtitle, { color: theme.onSurfaceMuted }]}>
                  {callout.subtitle}
                </Text>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              hitSlop={8}
              onPress={() => setCallout(null)}
            >
              <Text style={[styles.calloutClose, { color: theme.onSurfaceMuted }]}>✕</Text>
            </Pressable>
          </View>
          {callout.value ? (
            <View style={styles.metric}>
              <Text style={[styles.metricValue, { color: theme.accent }]}>
                {callout.value}
              </Text>
              {callout.fraction != null ? (
                <View style={styles.metricBarWrap}>
                  <View style={[styles.metricTrack, { backgroundColor: theme.border }]}>
                    <View
                      style={{ flex: Math.max(0.02, callout.fraction), backgroundColor: theme.accent }}
                    />
                    <View style={{ flex: 1 - Math.max(0.02, callout.fraction) }} />
                  </View>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    aspectRatio: MAP_WIDTH / MAP_HEIGHT,
    overflow: "hidden",
  },
  search: { position: "absolute", top: 10, left: 10, right: 10 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  searchInput: { flex: 1, fontSize: 14, padding: 0 },
  results: {
    borderRadius: 14,
    marginTop: 6,
    borderWidth: 1,
    overflow: "hidden",
  },
  result: { paddingVertical: 9, paddingHorizontal: 14 },
  resultText: { fontSize: 14 },
  resultMeta: { fontSize: 11 },
  legend: { position: "absolute", left: 10 },
  callout: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    paddingTop: 8,
    paddingBottom: 16,
    paddingHorizontal: 18,
  },
  grab: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 12,
  },
  calloutRow: { flexDirection: "row", alignItems: "flex-start" },
  calloutBody: { flex: 1 },
  calloutTitle: { fontSize: 19, fontWeight: "700" },
  calloutSubtitle: { fontSize: 12, marginTop: 2 },
  calloutClose: { fontSize: 16, paddingLeft: 10 },
  metric: { flexDirection: "row", alignItems: "flex-end", marginTop: 14, gap: 12 },
  metricValue: { fontSize: 32, fontWeight: "800", lineHeight: 34 },
  metricBarWrap: { flex: 1, paddingBottom: 6 },
  metricTrack: { height: 6, borderRadius: 3, overflow: "hidden", flexDirection: "row" },
});
