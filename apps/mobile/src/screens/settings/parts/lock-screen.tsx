import { notifications } from "@clearing/content/settings";
import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { Mark } from "@/components/art";
import { radius, space, useTheme } from "@/theme";

/** A reminder as it will show on the phone, so nobody has to guess what others may see. */
export function LockScreen({ body, time }: { body: string; time: string }) {
  const { color, textScale } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${notifications.title}. ${body}`}
      style={[styles.note, { backgroundColor: color.card, borderColor: color.line }]}
    >
      <View style={[styles.mark, { backgroundColor: color.brandWash }]}>
        <Mark size={30 * Math.min(textScale, 1.15)} />
      </View>
      <View style={styles.words}>
        <View style={styles.top}>
          <T as="label">{notifications.title}</T>
          <T as="small" tone="inkQuiet">
            {time}
          </T>
        </View>
        <T as="small">{body}</T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    flexDirection: "row",
    gap: space.m,
    borderRadius: radius.card,
    borderWidth: 1,
    padding: space.m + 2,
  },
  mark: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  words: { flex: 1, gap: 2 },
  top: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", columnGap: 12 },
});
