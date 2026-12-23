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
export const Rect = ({ testID }: Props) => <rect data-testid={testID} />;
export const Text = ({ x, y, children }: Props) => (
  <text x={x} y={y}>
    {children}
  </text>
);
