import type { ReactNode } from "react";

type Props = Record<string, any> & { children?: ReactNode };

export default function Svg({ viewBox, children }: Props) {
  return <svg viewBox={viewBox}>{children}</svg>;
}
export const G = ({ transform, children }: Props) => (
  <g transform={transform}>{children}</g>
);
export const Path = ({ testID, d, fill }: Props) => (
  <path data-testid={testID} d={d} fill={fill} />
);
export const Circle = ({ testID, r, fill }: Props) => (
  <circle data-testid={testID} r={r} fill={fill} />
);
export const Rect = ({ testID, fill }: Props) => (
  <rect data-testid={testID} fill={fill} />
);
export const Line = (_: Props) => <line />;
export const Ellipse = ({ fill }: Props) => <ellipse fill={fill} />;
export const Defs = ({ children }: Props) => <defs>{children}</defs>;
export const LinearGradient = ({ children }: Props) => <g>{children}</g>;
export const Stop = ({ stopColor }: Props) => <stop stop-color={stopColor} />;
export const Text = ({ x, y, children }: Props) => (
  <text x={x} y={y}>
    {children}
  </text>
);
