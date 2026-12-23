import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { DEFAULT_COLOR_SCALE } from "../rendering/colors";
import { MAP_THEME_LIGHT, type MapTheme } from "../models/theme";

export interface MapLegendProps {
  /** Low → high colors. Defaults to the theme's scale. */
  colorScale?: readonly string[];
  min: number;
  max: number;
  title?: string;
  style?: StyleProp<ViewStyle>;
  theme?: MapTheme;
}

const BAR_WIDTH = 132;

/** A compact choropleth legend: a gradient bar with its min/mid/max range. */
export function MapLegend({
  colorScale,
  min,
  max,
  title,
  style,
  theme = MAP_THEME_LIGHT,
}: MapLegendProps) {
  const scale = colorScale?.length
    ? colorScale
    : theme.colorScale.length
      ? theme.colorScale
      : DEFAULT_COLOR_SCALE;
  const fmt = (v: number) => (Math.round(v * 100) / 100).toString();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          shadowColor: "#0f172a",
          shadowOpacity: 0.16,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 4 },
          elevation: theme.elevation,
        },
        style,
      ]}
    >
      {title ? (
        <Text style={[styles.title, { color: theme.onSurface }]}>{title}</Text>
      ) : null}
      <Svg width={BAR_WIDTH} height={9}>
        <Defs>
          <LinearGradient id="drmLegendGrad" x1="0" y1="0" x2="1" y2="0">
            {scale.map((color, i) => (
              <Stop
                key={i}
                offset={scale.length > 1 ? i / (scale.length - 1) : 0}
                stopColor={color}
              />
            ))}
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={BAR_WIDTH} height={9} rx={4.5} fill="url(#drmLegendGrad)" />
      </Svg>
      <View style={styles.range}>
        <Text style={[styles.label, { color: theme.onSurfaceMuted }]}>{fmt(min)}</Text>
        <Text style={[styles.label, { color: theme.onSurfaceMuted }]}>
          {fmt((min + max) / 2)}
        </Text>
        <Text style={[styles.label, { color: theme.onSurfaceMuted }]}>{fmt(max)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    minWidth: BAR_WIDTH + 20,
  },
  title: { fontSize: 10, marginBottom: 5, fontWeight: "600" },
  range: {
    width: BAR_WIDTH,
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
  label: { fontSize: 9 },
});
