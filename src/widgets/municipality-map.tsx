import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Svg from "react-native-svg";
import { AnimatedFillPath } from "./animated-fill-path";
import { DEFAULT_COLORS } from "../rendering/colors";
import { MAP_THEME_LIGHT, type MapTheme } from "../models/theme";
import type { Province } from "../data/provinces";
import {
  getBoundaryAttribution,
  getMissingMunicipalities,
  getMunicipalityViewBox,
  getProvinceBoundaries,
  getProvinceMunicipalities,
  type Municipality,
} from "../geography/municipalities";
import type {
  MapColors,
  MunicipalityData,
  MunicipalityMessages,
  MunicipalityStyleResolver,
} from "../models/types";

const DEFAULT_MESSAGES: MunicipalityMessages = {
  back: "← Provincias",
  instruction: "Toca un municipio en el mapa o en la lista.",
  missing: "Sin polígono en esta fuente",
};

export interface MunicipalityMapProps {
  province: Province;
  data?: MunicipalityData;
  colors?: Partial<MapColors>;
  theme?: MapTheme;
  getMunicipalityStyle?: MunicipalityStyleResolver;
  animated?: boolean;
  messages?: Partial<MunicipalityMessages>;
  style?: StyleProp<ViewStyle>;
  onBack: () => void;
  onMunicipalityPress?: (municipality: Municipality) => void;
}

/** Province detail: municipal polygons plus the full municipality list. */
export function MunicipalityMap({
  province,
  data,
  colors: colorOverrides,
  theme: themeProp,
  getMunicipalityStyle,
  animated = true,
  messages,
  style,
  onBack,
  onMunicipalityPress,
}: MunicipalityMapProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const theme = themeProp ?? MAP_THEME_LIGHT;
  const colors = { ...DEFAULT_COLORS, ...colorOverrides };
  const text = { ...DEFAULT_MESSAGES, ...messages };
  const boundaries = getProvinceBoundaries(province.id);
  const municipalities = getProvinceMunicipalities(province.id);
  const missing = new Set(getMissingMunicipalities(province.id).map((m) => m.id));

  // Readable defaults from the theme so polygons stand out from the background.
  const defaultMuniFill =
    theme.colorScale.length > 1 ? theme.colorScale[1]! : colors.defaultFill;
  const muniStroke = theme.brightness === "light" ? "#475569" : theme.provinceStroke;

  const resolveFill = (id: string, name: string, selected: boolean): string => {
    const entry = data?.[id];
    const custom = getMunicipalityStyle?.({ id, name, provinceId: province.id, isMain: false }, {
      selected,
      data: entry,
    });
    if (custom?.fill) return custom.fill;
    if (selected) return entry?.selectedFill ?? theme.accent;
    return entry?.fill ?? defaultMuniFill;
  };

  const select = (municipality: Municipality) => {
    setSelectedId(municipality.id);
    onMunicipalityPress?.(municipality);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background, padding: 14 }, style]}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={onBack} hitSlop={8}>
          <Text
            style={[
              styles.back,
              {
                color: theme.accent,
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            {text.back}
          </Text>
        </Pressable>
        <Text style={[styles.title, { color: theme.onSurface }]}>{province.name}</Text>
        <Text style={[styles.count, { color: theme.onSurfaceMuted }]}>
          {municipalities.length}
        </Text>
      </View>
      <Text style={[styles.instruction, { color: theme.onSurfaceMuted }]}>
        {text.instruction}
      </Text>

      {boundaries.length > 0 ? (
        <Svg width="100%" height="52%" viewBox={getMunicipalityViewBox(boundaries)}>
          {boundaries.map((boundary) => (
            <AnimatedFillPath
              key={boundary.id}
              testID={boundary.id}
              d={boundary.path}
              fill={resolveFill(boundary.id, boundary.name, selectedId === boundary.id)}
              stroke={muniStroke}
              strokeWidth={0.6}
              animated={animated}
              onPress={() => {
                const municipality = municipalities.find((m) => m.id === boundary.id);
                if (municipality) select(municipality);
              }}
            />
          ))}
        </Svg>
      ) : null}

      <ScrollView style={styles.list}>
        {municipalities.map((municipality) => {
          const entry = data?.[municipality.id];
          const selected = selectedId === municipality.id;
          return (
            <Pressable
              key={municipality.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => select(municipality)}
              style={[styles.row, selected && { backgroundColor: theme.accent + "24" }]}
            >
              <Text
                style={[
                  styles.rowName,
                  { color: theme.onSurface, fontWeight: selected ? "600" : "400" },
                ]}
              >
                {municipality.name}
                {municipality.isMain ? " ★" : ""}
              </Text>
              <Text style={[styles.rowMeta, { color: theme.onSurfaceMuted }]}>
                {entry?.label ?? entry?.value ?? (missing.has(municipality.id) ? text.missing : "")}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={[styles.attribution, { color: theme.onSurfaceMuted }]}>
        {getBoundaryAttribution(province.id)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: "100%", flexGrow: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 2 },
  back: {
    fontSize: 13,
    fontWeight: "600",
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
    overflow: "hidden",
  },
  title: { fontSize: 18, fontWeight: "700", flex: 1 },
  count: { fontSize: 12 },
  instruction: { fontSize: 11, marginBottom: 6, marginTop: 4 },
  list: { flexGrow: 1 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginBottom: 2,
  },
  rowName: { fontSize: 13 },
  rowMeta: { fontSize: 12 },
  attribution: { fontSize: 9, marginTop: 6 },
});
