import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Icon, T, Tap } from "@/components";
import { Spot } from "@/components/art";
import type { SpotName } from "@/components/art";
import { radius, space, useTheme } from "@/theme";

/** A line in a notebook's index, with a drawing in the margin. `boxed` lifts one off the page. */
export function Row({
  art,
  label,
  detail,
  line,
  boxed,
  onPress,
}: {
  art: SpotName;
  label: string;
  detail?: string;
  /** A rule above it, for every line but the first. */
  line?: boolean;
  boxed?: boolean;
  onPress: () => void;
}) {
  const { color, textScale } = useTheme();
  // Words before pictures, when large text leaves little room for both.
  const roomy = useWindowDimensions().width / textScale >= 260;
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={detail ? `${label}. ${detail}` : label}
      style={[
        styles.row,
        line && { borderTopWidth: 1, borderTopColor: color.line },
        boxed && [styles.boxed, { backgroundColor: color.card, borderColor: color.line }],
      ]}
    >
      {roomy ? <Spot name={art} size={56} /> : null}
      <View style={styles.words}>
        <T as="strong">{label}</T>
        {detail ? (
          <T as="small" tone="inkSoft">
            {detail}
          </T>
        ) : null}
      </View>
      <Icon name="chevron-right" color={color.inkQuiet} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.m, paddingVertical: space.m },
  boxed: { borderWidth: 1, borderRadius: radius.card, paddingHorizontal: space.l },
  words: { flex: 1, gap: 2 },
});
