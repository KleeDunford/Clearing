import { kitWords } from "@clearing/content/kit";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { store, useStoreState } from "@/data";
import { radius, size, space, useTheme } from "@/theme";
import { useSay } from "./announce";
import { Button } from "./button";
import { T } from "./text";

/**
 * Says plainly when something didn't save. Shown over every screen until it does, just under the
 * header, so Back and Close can always be reached.
 */
export function SaveProblem() {
  return useStoreState().saveFailed ? <Problem /> : null;
}

/** Long enough to see that the button did something. */
const SEEN = 600;

function Problem() {
  const { color } = useTheme();
  const insets = useSafeAreaInsets();
  const [tried, setTried] = useState<"no" | "trying" | "again">("no");
  const retry = async () => {
    setTried("trying");
    await Promise.all([store.retry(), new Promise((resolve) => setTimeout(resolve, SEEN))]);
    setTried("again");
  };
  const { title, body, again, button } = kitWords.notSaved;
  useSay(tried === "no" ? `${title}. ${body}` : tried === "again" ? again : null, "now");
  return (
    <View style={[styles.place, { top: insets.top + size.button + space.xs }]}>
      <View style={[styles.box, { backgroundColor: color.card, borderColor: color.clay }]}>
        <T as="strong">{title}</T>
        <T as="small">{tried === "again" ? again : body}</T>
        <Button
          label={button}
          kind="secondary"
          busy={tried === "trying"}
          onPress={() => void retry()}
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
