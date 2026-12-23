import { kitWords } from "@clearing/content/kit";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { store, useStoreState } from "@/data";
import { radius, size, space, useTheme } from "@/theme";
import { Button } from "./button";
import { T } from "./text";

/**
 * Says plainly when something didn't save. Shown over every screen until it does, just under the
 * header, so Back and Close can always be reached.
 */
export function SaveProblem() {
  const { saveFailed } = useStoreState();
  const { color } = useTheme();
  const insets = useSafeAreaInsets();
  if (!saveFailed) return null;
  return (
    <View
      accessibilityLiveRegion="assertive"
      style={[styles.place, { top: insets.top + size.button + space.xs }]}
    >
      <View style={[styles.box, { backgroundColor: color.card, borderColor: color.clay }]}>
        <T as="strong">{kitWords.notSaved.title}</T>
        <T as="small">{kitWords.notSaved.body}</T>
        <Button
          label={kitWords.notSaved.button}
          kind="secondary"
          onPress={() => void store.retry()}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { position: "absolute", left: space.l, right: space.l, pointerEvents: "box-none" },
  box: {
    width: "100%",
    maxWidth: size.page,
    alignSelf: "center",
    borderWidth: 1.5,
    borderRadius: radius.card,
    padding: space.l,
    gap: space.m,
  },
});
