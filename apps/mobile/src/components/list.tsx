import { Children } from "react";
import type { ReactNode } from "react";
import { View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";

/**
 * Things of one kind, one under another, that have their own look: rooms, cards, the habits on the
 * roadmap. Each child is one of them. A browser says how many there are and which one this is.
 * Ruled rows that open something have <Lines>, which is a list already.
 */
export function List({
  children,
  label,
  style,
}: {
  children: ReactNode;
  /** What they are, when no heading over the list says it. */
  label?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View role="list" accessibilityLabel={label} style={style}>
      {Children.map(children, (child) => (child ? <View role="listitem">{child}</View> : null))}
    </View>
  );
}
