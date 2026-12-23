import { useEffect, useRef, useState } from "react";
import { Path } from "react-native-svg";
import { blendColors } from "../rendering/colors";
import { tween } from "../rendering/zoom";

const FILL_ANIM_MS = 200;

/** Crossfades to the latest color when it changes, on the JS thread (no deps). */
export function useAnimatedColor(target: string, enabled: boolean): string {
  const [shown, setShown] = useState(target);
  const shownRef = useRef(target);
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (!enabled || shownRef.current === target) {
      shownRef.current = target;
      setShown(target);
      return;
    }
    const from = shownRef.current;
    return tween(FILL_ANIM_MS, (t) => {
      const next = blendColors(from, target, t);
      shownRef.current = next;
      setShown(next);
    });
  }, [target, enabled]);
  return enabled ? shown : target;
}

interface AnimatedFillPathProps {
  testID?: string;
  d: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity?: number;
  disabled?: boolean;
  animated: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
}

/** An SVG path whose fill animates when it changes. */
export function AnimatedFillPath({ fill, animated, ...rest }: AnimatedFillPathProps) {
  return <Path fill={useAnimatedColor(fill, animated)} {...rest} />;
}
