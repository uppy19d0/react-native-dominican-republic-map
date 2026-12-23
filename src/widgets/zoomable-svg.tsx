import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ElementRef,
  type ReactNode,
} from "react";
import {
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type ViewProps,
} from "react-native";
import Svg, { Defs, G, LinearGradient, Rect, Stop } from "react-native-svg";
import {
  MAP_HEIGHT,
  MAP_MIN_X,
  MAP_MIN_Y,
  MAP_VIEW_BOX,
  MAP_WIDTH,
} from "../data/provinces";
import type { MapMessages } from "../models/types";
import { type MapTheme } from "../models/theme";
import {
  fitBounds,
  INITIAL_ZOOM,
  lerpZoom,
  MAP_CENTER,
  toViewBox,
  transformZoom,
  tween,
  type Point,
  type ZoomState,
} from "../rendering/zoom";

/** Imperative zoom handle, populated on [apiRef] for the map controller. */
export interface ZoomApi {
  zoomToBounds(bounds: readonly number[]): void;
  reset(): void;
}

const DRAG_THRESHOLD = 6;
const BUTTON_STEP = 1.8;
const ZOOM_ANIM_MS = 260;
const DOUBLE_TAP_MS = 280;
const DOUBLE_TAP_DIST = 30;
const DOUBLE_TAP_SCALE = 2.5;

interface Gesture {
  touches: number;
  distance: number;
  center: Point;
  zoom: ZoomState;
}

/**
 * Owns the zoom state. The map is passed as `children`, so its elements keep
 * their identity and React skips the 32 provinces on every gesture frame.
 * Pinch and pan follow the fingers directly; buttons and double-tap animate.
 */
export function ZoomableSvg({
  accessibility,
  animated,
  enabled,
  showControls,
  maxScale,
  messages,
  theme,
  apiRef,
  children,
}: {
  /** Applied to the map only, so the zoom buttons stay reachable. */
  accessibility: ViewProps;
  animated: boolean;
  enabled: boolean;
  showControls: boolean;
  maxScale: number;
  messages: MapMessages;
  theme: MapTheme;
  apiRef?: { current: ZoomApi | null };
  children: ReactNode;
}) {
  const [zoom, setZoom] = useState(INITIAL_ZOOM);
  const active = enabled ? zoom : INITIAL_ZOOM;
  const [bgStart, bgEnd] = theme.backgroundGradient;

  const container = useRef<ElementRef<typeof View>>(null);
  const frame = useRef({ x: 0, y: 0, width: 0, height: 0 });
  const gesture = useRef<Gesture | null>(null);
  const lastTap = useRef<{ time: number; x: number; y: number } | null>(null);
  const pendingDoubleTap = useRef<Point | null>(null);
  const cancelTween = useRef<(() => void) | null>(null);
  // Read by the responder and the controls, which are created once.
  const latest = useRef({ zoom: active, enabled, maxScale, animated });
  latest.current = { zoom: active, enabled, maxScale, animated };

  const control = useMemo(() => {
    const stopTween = () => {
      cancelTween.current?.();
      cancelTween.current = null;
    };
    const commit = (next: ZoomState) => {
      latest.current.zoom = next;
      setZoom(next);
    };
    const animateTo = (target: ZoomState) => {
      stopTween();
      const from = latest.current.zoom;
      if (
        !latest.current.animated ||
        (from.scale === target.scale && from.x === target.x && from.y === target.y)
      ) {
        commit(target);
        return;
      }
      cancelTween.current = tween(ZOOM_ANIM_MS, (t) => commit(lerpZoom(from, target, t)));
    };
    const zoomBy = (factor: number) =>
      animateTo(
        transformZoom(latest.current.zoom, factor, MAP_CENTER, MAP_CENTER, latest.current.maxScale),
      );
    const reset = () => animateTo(INITIAL_ZOOM);
    const zoomToBounds = (bounds: readonly number[]) =>
      animateTo(fitBounds(bounds, latest.current.maxScale));

    const measure = () =>
      container.current?.measure((_x, _y, width, height, pageX, pageY) => {
        if (width > 0) frame.current = { x: pageX, y: pageY, width, height };
      });

    const read = (event: GestureResponderEvent): Omit<Gesture, "zoom"> | null => {
      const [a, b] = event.nativeEvent.touches;
      if (!a) return null;
      const page = b
        ? { x: (a.pageX + b.pageX) / 2, y: (a.pageY + b.pageY) / 2 }
        : { x: a.pageX, y: a.pageY };
      const { x, y, width, height } = frame.current;
      return {
        touches: b ? 2 : 1,
        distance: b ? Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY) : 0,
        center: toViewBox({ x: page.x - x, y: page.y - y }, { width, height }),
      };
    };

    const doubleTapZoom = (page: Point) => {
      const { x, y, width, height } = frame.current;
      if (!(width > 0)) return;
      const focal = toViewBox({ x: page.x - x, y: page.y - y }, { width, height });
      const current = latest.current.zoom;
      const target =
        current.scale > 1.5
          ? INITIAL_ZOOM
          : transformZoom(current, DOUBLE_TAP_SCALE / current.scale, focal, focal, latest.current.maxScale);
      animateTo(target);
    };

    const end = () => {
      gesture.current = null;
    };

    const responder = PanResponder.create({
      onStartShouldSetPanResponderCapture: (event) => {
        measure();
        if (!latest.current.enabled) return false;
        const [a, b] = event.nativeEvent.touches;
        if (!a || b) return false;
        const now = Date.now();
        const last = lastTap.current;
        if (last && now - last.time < DOUBLE_TAP_MS && Math.hypot(a.pageX - last.x, a.pageY - last.y) < DOUBLE_TAP_DIST) {
          lastTap.current = null;
          pendingDoubleTap.current = { x: a.pageX, y: a.pageY };
          return true;
        }
        lastTap.current = { time: now, x: a.pageX, y: a.pageY };
        return false;
      },
      // At scale 1 a single finger is left alone so parent lists can scroll.
      onMoveShouldSetPanResponderCapture: (event, state) => {
        if (!latest.current.enabled) return false;
        if (event.nativeEvent.touches.length >= 2) return true;
        return latest.current.zoom.scale > 1 && Math.hypot(state.dx, state.dy) > DRAG_THRESHOLD;
      },
      onPanResponderGrant: () => {
        end();
        if (pendingDoubleTap.current) {
          const point = pendingDoubleTap.current;
          pendingDoubleTap.current = null;
          doubleTapZoom(point);
        } else {
          stopTween();
        }
      },
      onPanResponderMove: (event) => {
        if (pendingDoubleTap.current) return;
        const now = read(event);
        if (!now) return;
        const start = gesture.current;
        // Restart when a finger is added or lifted, to avoid jumps.
        if (!start || start.touches !== now.touches) {
          gesture.current = { ...now, zoom: latest.current.zoom };
          return;
        }
        const factor = start.distance > 0 ? now.distance / start.distance : 1;
        commit(transformZoom(start.zoom, factor, start.center, now.center, latest.current.maxScale));
      },
      onPanResponderRelease: end,
      onPanResponderTerminate: end,
      onPanResponderTerminationRequest: () => false,
    });

    return { panHandlers: responder.panHandlers, zoomBy, reset, zoomToBounds };
  }, []);

  useEffect(() => {
    if (!apiRef) return;
    apiRef.current = { zoomToBounds: control.zoomToBounds, reset: control.reset };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, control]);

  return (
    <>
      <View
        ref={container}
        collapsable={false}
        style={styles.fill}
        {...accessibility}
        {...control.panHandlers}
      >
        <Svg width="100%" height="100%" viewBox={MAP_VIEW_BOX}>
          {bgStart && bgEnd ? (
            <>
              <Defs>
                <LinearGradient id="drmBg" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset={0} stopColor={bgStart} />
                  <Stop offset={1} stopColor={bgEnd} />
                </LinearGradient>
              </Defs>
              <Rect
                x={MAP_MIN_X}
                y={MAP_MIN_Y}
                width={MAP_WIDTH}
                height={MAP_HEIGHT}
                fill="url(#drmBg)"
              />
            </>
          ) : null}
          <G transform={`translate(${active.x} ${active.y}) scale(${active.scale})`}>
            {children}
          </G>
        </Svg>
      </View>
      {enabled && showControls ? (
        <View
          style={[
            styles.controls,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              shadowColor: "#0f172a",
              shadowOpacity: 0.16,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 4 },
              elevation: theme.elevation,
            },
          ]}
        >
          <ZoomButton
            label={messages.zoomIn}
            text="+"
            theme={theme}
            disabled={active.scale >= maxScale}
            onPress={() => control.zoomBy(BUTTON_STEP)}
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <ZoomButton
            label={messages.zoomOut}
            text="−"
            theme={theme}
            disabled={active.scale <= 1}
            onPress={() => control.zoomBy(1 / BUTTON_STEP)}
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <ZoomButton
            label={messages.resetZoom}
            text="⟲"
            theme={theme}
            disabled={active.scale <= 1}
            onPress={control.reset}
          />
        </View>
      ) : null}
    </>
  );
}

function ZoomButton({
  label,
  text,
  theme,
  disabled,
  onPress,
}: {
  label: string;
  text: string;
  theme: MapTheme;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      style={[styles.button, disabled && styles.buttonDisabled]}
    >
      <Text allowFontScaling={false} style={[styles.buttonText, { color: theme.onSurface }]}>
        {text}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  // Top right is open sea, so the buttons cover no province at scale 1. One
  // grouped pill with hairline dividers.
  controls: {
    position: "absolute",
    top: 10,
    right: 10,
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
  },
  divider: { width: 40, height: 1 },
  button: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { fontSize: 20, lineHeight: 24 },
});
