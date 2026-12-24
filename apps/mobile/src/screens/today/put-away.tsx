import { StyleSheet } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { Icon, Tap } from "@/components";
import { radius, size, useTheme } from "@/theme";

/** The X beside what the app offers by itself. `label` says what goes. */
export function PutAway({
  label,
  onPress,
  style,
}: {
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { color } = useTheme();
  return (
    <Tap onPress={onPress} accessibilityLabel={label} style={[styles.x, style]}>
      <Icon name="x" size={18} color={color.inkQuiet} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  x: {
    // Narrower than it is tall, so that the words beside it keep their place.
    width: 40,
    height: size.target,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
  },
});
