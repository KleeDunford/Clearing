import type { ThingId } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme";
import { isThing, Thing } from "../art/characters";

/** A thing by itself on the page. What it is called is always in the words beside it. */
export function TheThing({ id, size = 132 }: { id: ThingId; size?: number }) {
  const { isDark } = useTheme();
  if (!isThing(id)) return null;
  return (
    <View style={styles.thing}>
      <Thing id={id} size={size} onDark={isDark} lit={isDark} />
    </View>
  );
}

const styles = StyleSheet.create({ thing: { alignSelf: "center" } });
