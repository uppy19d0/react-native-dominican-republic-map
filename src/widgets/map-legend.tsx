import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { DEFAULT_COLOR_SCALE } from "../rendering/colors";

export interface MapLegendProps {
  /** Low → high colors. Defaults to the built-in blue scale. */
  colorScale?: readonly string[];
  min: number;
  max: number;
  title?: string;
  style?: StyleProp<ViewStyle>;
}

/** A compact choropleth legend: a color bar with its value range. */
export function MapLegend({ colorScale, min, max, title, style }: MapLegendProps) {
  const scale = colorScale?.length ? colorScale : DEFAULT_COLOR_SCALE;
  const fmt = (v: number) => (Math.round(v * 100) / 100).toString();
  return (
    <View style={[styles.card, style]}>
      {title ? <Text style={styles.title}>{title}</Text> : null}
      <View style={styles.bar}>
        {scale.map((color, i) => (
          <View key={i} style={[styles.swatch, { backgroundColor: color }]} />
        ))}
      </View>
      <View style={styles.range}>
        <Text style={styles.label}>{fmt(min)}</Text>
        <Text style={styles.label}>{fmt(max)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffffee",
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 8,
    minWidth: 120,
  },
  title: { fontSize: 10, color: "#475569", marginBottom: 4, fontWeight: "600" },
  bar: { flexDirection: "row", height: 8, borderRadius: 4, overflow: "hidden" },
  swatch: { flex: 1 },
  range: { flexDirection: "row", justifyContent: "space-between", marginTop: 2 },
  label: { fontSize: 9, color: "#64748b" },
});
