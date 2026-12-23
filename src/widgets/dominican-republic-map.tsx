import { useEffect, useMemo, useRef, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Circle, G, Text as SvgText } from "react-native-svg";
import {
  DEFAULT_COLORS,
  DEFAULT_COLOR_SCALE,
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
import { AnimatedFillPath } from "./animated-fill-path";
import { MapLegend } from "./map-legend";
import { MarkerIcon } from "../rendering/marker-icon";
import { MunicipalityMap } from "./municipality-map";
import { findProvinceByName, getProvince, normalizeProvinceSearch } from "../geography/provinces";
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
}

export function DominicanRepublicMap({
  style,
  testID,
  accessibilityLabel = `Mapa de ${MAP_NAME_ES}`,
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

  const focused = focusedProvince === undefined ? ownFocused : focusedProvince;
  const setFocused = (id: ProvinceId | null) => {
    if (focusedProvince === undefined) setOwnFocused(id);
    onFocusedProvinceChange?.(id);
  };
  const selected = selectedProvinces ?? ownSelection;
  const colors = { ...DEFAULT_COLORS, ...colorOverrides };
  const scale = colorScale?.length ? colorScale : DEFAULT_COLOR_SCALE;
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
    return {
      title: province.name,
      subtitle: province.region,
      value: entry?.label ?? (entry?.value != null ? String(entry.value) : undefined),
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
          style={[styles.container, style]}
          province={province}
          data={municipalityData}
          colors={colorOverrides}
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

  return (
    <View style={[styles.container, style]} testID={testID}>
      <ZoomableSvg
        animated={animated}
        apiRef={zoomApi}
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
          const state = {
            pressed: pressedId === province.id,
            selected: selected.includes(province.id),
            disabled: isDisabled(province.id),
            data: entry,
          };
          const custom = getProvinceStyle?.(province, state);
          return (
            <AnimatedFillPath
              key={province.id}
              testID={province.id}
              d={province.path}
              fill={
                custom?.fill ??
                resolveProvinceFill({ ...state, domain, colorScale: scale, colors })
              }
              stroke={custom?.stroke ?? entry?.stroke ?? colors.defaultStroke}
              strokeWidth={custom?.strokeWidth ?? strokeWidth}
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
        })}

        {showLabels
          ? PROVINCES.map((province) => (
              <SvgText
                key={province.id}
                x={province.labelX}
                // Baseline offset: alignmentBaseline differs between platforms.
                y={province.labelY + 4}
                fill={colors.label}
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
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={searchPlaceholder}
            placeholderTextColor="#94a3b8"
            style={styles.searchInput}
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
          {matches.length > 0 ? (
            <View style={styles.results}>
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
                  <Text style={styles.resultText}>{province.name}</Text>
                  <Text style={styles.resultMeta}>{province.region}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {showLegend && domain ? (
        <View style={styles.legend} pointerEvents="none">
          <MapLegend colorScale={scale} min={domain.min} max={domain.max} title={legendTitle} />
        </View>
      ) : null}

      {showCallout && callout ? (
        <View style={styles.callout}>
          <View style={styles.calloutBody}>
            <Text style={styles.calloutTitle}>{callout.title}</Text>
            {callout.subtitle ? (
              <Text style={styles.calloutSubtitle}>{callout.subtitle}</Text>
            ) : null}
            {callout.value ? (
              <Text style={styles.calloutValue}>{callout.value}</Text>
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
            hitSlop={8}
            onPress={() => setCallout(null)}
          >
            <Text style={styles.calloutClose}>✕</Text>
          </Pressable>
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
  search: { position: "absolute", top: 8, left: 8, right: 8 },
  searchInput: {
    backgroundColor: "#ffffff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    color: "#0f172a",
  },
  results: {
    backgroundColor: "#ffffff",
    borderRadius: 10,
    marginTop: 4,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    overflow: "hidden",
  },
  result: { paddingVertical: 9, paddingHorizontal: 12 },
  resultText: { fontSize: 14, color: "#0f172a" },
  resultMeta: { fontSize: 11, color: "#64748b" },
  legend: { position: "absolute", left: 8, bottom: 8 },
  callout: {
    position: "absolute",
    left: 8,
    right: 8,
    bottom: 8,
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#0f172a",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  calloutBody: { flex: 1 },
  calloutTitle: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  calloutSubtitle: { color: "#cbd5e1", fontSize: 12, marginTop: 1 },
  calloutValue: { color: "#93c5fd", fontSize: 18, fontWeight: "800", marginTop: 4 },
  calloutClose: { color: "#94a3b8", fontSize: 16, paddingLeft: 10 },
});
