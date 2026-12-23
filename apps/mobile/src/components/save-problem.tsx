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
      <T as="strong">Your last change isn&apos;t saved yet</T>
      <T as="small">It&apos;s still here while the app is open. This device may be out of space.</T>
      <Button label="Try saving again" kind="secondary" onPress={() => void store.retry()} />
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
