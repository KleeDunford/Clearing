import { thingWords } from "@clearing/content/glade";
import type { ThingId } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Icon, T, Tap } from "@/components";
import { space, useTheme } from "@/theme";
import { isThing, Thing } from "../art/characters";

export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Which one? The things as drawings with their names, on the paper itself. */
export function ThingList({
  title,
  things,
  onPick,
}: {
  title: string;
  things: readonly ThingId[];
  onPick: (thingId: ThingId) => void;
}) {
  const { color, isDark } = useTheme();
  return (
    <View>
      <T as="heading">{title}</T>
      {things.filter(isThing).map((id, i) => (
        <Tap
          key={id}
          onPress={() => onPick(id)}
          accessibilityLabel={capital(thingWords(id).the)}
          style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: color.line }]}
        >
          <Thing id={id} size={60} onDark={isDark} lit={isDark} />
          <T as="strong" style={styles.name}>
            {capital(thingWords(id).the)}
          </T>
          <Icon name="chevron-right" color={color.inkQuiet} />
        </Tap>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.m, paddingVertical: space.s },
  name: { flex: 1 },
});
