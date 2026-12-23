import { safetyWords } from "@clearing/content/safety";
import { StyleSheet, View } from "react-native";
import { More, T } from "@/components";
import { space } from "@/theme";

const { title, items } = safetyWords.found;

/** Papers, medicine, needles and the rest: what to do with each, folded away until one turns up. */
export function CarefulWith() {
  return (
    <More label={title}>
      <View style={styles.list}>
        {items.map(({ what, how }) => (
          <View key={what} style={styles.item}>
            <T as="strong">{what}</T>
            <T>{how}</T>
          </View>
        ))}
      </View>
    </More>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.m },
  item: { gap: 2 },
});
