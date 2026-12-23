import { share } from "@clearing/content/share";
import { useNavigation, useRouter } from "expo-router";
import { useEffect } from "react";
import { BackHandler, Platform, StyleSheet, View } from "react-native";
import { Button, Screen, T } from "@/components";
import { Spot } from "@/components/art";
import { Settle } from "@/components/motion";
import { space } from "@/theme";

/**
 * After the share menu closes. A phone doesn't always say whether the message went, so back
 * returns to it, unchanged.
 */
export function Sent({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const router = useRouter();
  const navigation = useNavigation();
  useEffect(() => {
    if (Platform.OS === "web") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  /** Out of Share altogether, back to whatever opened it. */
  const done = () => {
    onDone();
    const { routes = [], index = 0 } = navigation.getState() ?? {};
    const overList = routes[index - 1]?.name === routes[index]?.name;
    const steps = overList ? 2 : 1;
    if (index >= steps) router.dismiss(steps);
    else router.replace("/");
  };
  return (
    <Screen back={onBack} footer={<Button label={share.after.done} onPress={done} />}>
      <View style={styles.middle}>
        <Settle>
          <Spot name="letter" size={160} />
        </Settle>
        <View style={styles.words}>
          <T as="heading" center>
            {share.after.title}
          </T>
          <T tone="inkSoft" center>
            {share.after.body}
          </T>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  middle: { flexGrow: 1, justifyContent: "center", gap: space.xl, paddingBottom: space.xxl },
  words: { gap: space.s },
});
