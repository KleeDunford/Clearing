import { supporterSay } from "@clearing/content/supporter";
import { StyleSheet, View } from "react-native";
import { Icon, spoken, T, Tap } from "@/components";
import { space, useTheme } from "@/theme";

/** At the foot of one page of several: the one after it. */
export function NextRow({ title, onPress }: { title: string; onPress: () => void }) {
  const { color } = useTheme();
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={spoken(`${supporterSay.next}:`, title)}
      style={[styles.next, { borderTopColor: color.line }]}
    >
      <View style={styles.words}>
        <T as="small" tone="inkSoft">
          {supporterSay.next}
        </T>
        <T as="strong">{title}</T>
      </View>
      <Icon name="chevron-right" color={color.inkQuiet} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  next: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    borderTopWidth: 1,
    paddingTop: space.l,
    marginTop: space.l,
  },
  words: { flex: 1 },
});
