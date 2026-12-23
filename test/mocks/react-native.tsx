// Minimal DOM stand-ins: react-native ships Flow sources Node cannot load.
import type { ReactNode } from "react";

type Props = Record<string, unknown> & { children?: ReactNode };

/** Props of the last rendered map surface, to drive its accessibility actions. */
export const surface: { props?: Props } = {};

export function View(props: Props) {
  if (props.accessible) surface.props = props;
  return (
    <div
      data-testid={props.testID as string}
      aria-label={props.accessibilityLabel as string}
    >
      {props.children}
    </div>
  );
}
export function Pressable(props: Props) {
  return (
    <button aria-label={props.accessibilityLabel as string}>
      {props.children}
    </button>
  );
}
export const Text = ({ children }: Props) => <span>{children}</span>;
export const ScrollView = ({ children }: Props) => <div>{children}</div>;
export const TextInput = (props: Props) => <input placeholder={props.placeholder as string} />;
export const StyleSheet = { create: <T,>(styles: T) => styles };
export const PanResponder = { create: () => ({ panHandlers: {} }) };
