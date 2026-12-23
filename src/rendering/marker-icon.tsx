import { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import type { MapMarkerIcon } from "../models/types";

/** Built-in marker glyphs, drawn centered on (0,0) in viewBox units. */
export function MarkerIcon({
  icon = "dot",
  size = 7,
  fill,
  stroke,
  shadow = false,
}: {
  icon?: MapMarkerIcon;
  size?: number;
  fill: string;
  stroke: string;
  /** Draws a soft ground shadow under the marker. */
  shadow?: boolean;
}) {
  const s = size / 12;
  const ground = shadow ? (
    <Ellipse cx={0} cy={size * 0.95} rx={size * 0.95} ry={size * 0.42} fill="#0f172a" opacity={0.28} />
  ) : null;
  if (icon === "dot") {
    return (
      <>
        {ground}
        <Circle cx={0} cy={0} r={size} fill={fill} stroke={stroke} strokeWidth={2} />
      </>
    );
  }
  return (
    <>
      {ground}
      <G scale={s}>
      {icon === "pin" ? (
        <>
          <Path d="M0 -15C-7.7 -15 -14 -8.7 -14 -1c0 10.2 14 21 14 21S14 9.2 14 -1C14 -8.7 7.7 -15 0 -15Z" fill={fill} stroke={stroke} strokeWidth={2} />
          <Circle cx={0} cy={-1} r={4.4} fill={stroke} opacity={0.95} />
        </>
      ) : icon === "car" ? (
        <>
          <Path d="M-16 0h3.3l3-7.5H8.8L12.5 0H16v8H-16V0Z" fill={fill} stroke={stroke} strokeLinejoin="round" strokeWidth={2} />
          <Path d="M-7 -5h5v5h-7l2-5Zm7 0h7l2.3 5H0v-5Z" fill={stroke} opacity={0.9} />
          <Circle cx={-9} cy={8} r={3.1} fill={stroke} />
          <Circle cx={9} cy={8} r={3.1} fill={stroke} />
        </>
      ) : icon === "pickup" || icon === "truck" ? (
        <>
          <Path d="M-17 -6H2v13h-19V-6Zm19 3h8l7 7v3H2V-3Z" fill={fill} stroke={stroke} strokeLinejoin="round" strokeWidth={2} />
          <Path d="M5 -1h4l3.8 4H5v-4Z" fill={stroke} opacity={0.9} />
          <Circle cx={-10} cy={8} r={3.1} fill={stroke} />
          <Circle cx={10} cy={8} r={3.1} fill={stroke} />
        </>
      ) : icon === "people" ? (
        <>
          <Circle cx={-7} cy={-7} r={4.6} fill={fill} stroke={stroke} strokeWidth={2} />
          <Circle cx={8} cy={-6} r={4.1} fill={fill} stroke={stroke} strokeWidth={2} />
          <Path d="M-16 10c1.4-7.3 5-10.8 9-10.8S0.7 2.7 2 10H-16Zm0 0h31c-1.1-6.2-3.9-9.2-7.2-9.2-2.4 0-4.5 1.5-5.8 4.5" fill={fill} stroke={stroke} strokeLinejoin="round" strokeWidth={2} />
        </>
      ) : icon === "building" || icon === "school" ? (
        <>
          {icon === "school" ? (
            <Path d="M-16 -7L0 -15 16 -7" fill="none" stroke={stroke} strokeLinejoin="round" strokeWidth={2.2} />
          ) : null}
          <Rect x={-13} y={-10} width={26} height={24} rx={2} fill={fill} stroke={stroke} strokeWidth={2} />
          <Path d="M-7 -4h4v4h-4v-4Zm10 0h4v4H3v-4ZM-7 6h4v4h-4V6Zm10 0h4v4H3V6Z" fill={stroke} opacity={0.85} />
        </>
      ) : icon === "hospital" ? (
        <>
          <Rect x={-13} y={-13} width={26} height={26} rx={4} fill={fill} stroke={stroke} strokeWidth={2} />
          <Path d="M-2 -8h4v6h6v4H2v6h-4V2h-6v-4h6v-6Z" fill={stroke} />
        </>
      ) : icon === "shield" ? (
        <Path d="M0 -15 13 -10v8c0 8-5.1 14.2-13 18C-7.9 12.2-13 6-13-2v-8L0-15Z" fill={fill} stroke={stroke} strokeLinejoin="round" strokeWidth={2} />
      ) : icon === "warning" ? (
        <>
          <Path d="M0 -15 16 13h-32L0-15Z" fill={fill} stroke={stroke} strokeLinejoin="round" strokeWidth={2} />
          <Path d="M-1.5 -5h3v9h-3v-9Zm0 12h3v3h-3V7Z" fill={stroke} />
        </>
      ) : (
        <Circle cx={0} cy={0} r={12} fill={fill} stroke={stroke} strokeWidth={2.5} />
      )}
      </G>
    </>
  );
}
