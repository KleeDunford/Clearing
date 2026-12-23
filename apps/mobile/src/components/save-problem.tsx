import { kitWords } from "@clearing/content/kit";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { store, useStoreState } from "@/data";
import { radius, space, useTheme } from "@/theme";
import { Button } from "./button";
import { T } from "./text";

/** Says plainly when something didn't save. Shown over every screen until it does. */
export function SaveProblem() {
  const { saveFailed } = useStoreState();
  const { color } = useTheme();
  const insets = useSafeAreaInsets();
  if (!saveFailed) return null;
  return (
    <View
      accessibilityLiveRegion="assertive"
      style={[
        styles.box,
        { top: insets.top + space.s, backgroundColor: color.card, borderColor: color.clay },
      ]}
    >
      <T as="strong">{kitWords.notSaved.title}</T>
      <T as="small">{kitWords.notSaved.body}</T>
      <Button
        label={kitWords.notSaved.button}
        kind="secondary"
        onPress={() => void store.retry()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    position: "absolute",
    left: space.l,
    right: space.l,
    borderWidth: 1.5,
    borderRadius: radius.card,
    padding: space.l,
    gap: space.s,
  },
});
