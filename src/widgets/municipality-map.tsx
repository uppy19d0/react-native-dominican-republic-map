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
  getMunicipalityStyle,
  animated = true,
  messages,
  style,
  onBack,
  onMunicipalityPress,
}: MunicipalityMapProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const colors = { ...DEFAULT_COLORS, ...colorOverrides };
  const text = { ...DEFAULT_MESSAGES, ...messages };
  const boundaries = getProvinceBoundaries(province.id);
  const municipalities = getProvinceMunicipalities(province.id);
  const missing = new Set(getMissingMunicipalities(province.id).map((m) => m.id));

  const resolveFill = (id: string, name: string, selected: boolean): string => {
    const entry = data?.[id];
    const custom = getMunicipalityStyle?.({ id, name, provinceId: province.id, isMain: false }, {
      selected,
      data: entry,
    });
    if (custom?.fill) return custom.fill;
    if (selected) return entry?.selectedFill ?? colors.selectedFill;
    return entry?.fill ?? colors.defaultFill;
  };

  const select = (municipality: Municipality) => {
    setSelectedId(municipality.id);
    onMunicipalityPress?.(municipality);
  };

  return (
    <View style={[styles.container, style]}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={onBack} hitSlop={8}>
          <Text style={styles.back}>{text.back}</Text>
        </Pressable>
        <Text style={styles.title}>{province.name}</Text>
        <Text style={styles.count}>{municipalities.length}</Text>
      </View>
      <Text style={styles.instruction}>{text.instruction}</Text>

      {boundaries.length > 0 ? (
        <Svg width="100%" height="55%" viewBox={getMunicipalityViewBox(boundaries)}>
          {boundaries.map((boundary) => (
            <AnimatedFillPath
              key={boundary.id}
              testID={boundary.id}
              d={boundary.path}
              fill={resolveFill(boundary.id, boundary.name, selectedId === boundary.id)}
              stroke={colors.defaultStroke}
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
              style={[styles.row, selected && { backgroundColor: colors.selectedFill + "22" }]}
            >
              <Text style={styles.rowName}>
                {municipality.name}
                {municipality.isMain ? " ★" : ""}
              </Text>
              <Text style={styles.rowMeta}>
                {entry?.label ?? entry?.value ?? (missing.has(municipality.id) ? text.missing : "")}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={styles.attribution}>{getBoundaryAttribution(province.id)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: "100%", flexGrow: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 2 },
  back: { color: "#2563eb", fontSize: 13, fontWeight: "600" },
  title: { fontSize: 16, fontWeight: "700", color: "#0f172a", flex: 1 },
  count: { fontSize: 12, color: "#64748b" },
  instruction: { fontSize: 11, color: "#64748b", marginBottom: 6 },
  list: { maxHeight: 180 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 8,
  },
  rowName: { fontSize: 13, color: "#0f172a" },
  rowMeta: { fontSize: 12, color: "#64748b" },
  attribution: { fontSize: 9, color: "#94a3b8", marginTop: 6 },
});
