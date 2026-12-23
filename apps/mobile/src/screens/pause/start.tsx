import { lengthLabels, pauseWords, waitingWords } from "@clearing/content/pause";
import { waitingList } from "@clearing/core";
import type { PauseLength } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Screen, T } from "@/components";
import type { SpotName } from "@/components/art";
import { useData, useToday } from "@/data";
import { space } from "@/theme";
import { Row } from "../reframes/row";

export const lengthArt: Record<PauseLength, SpotName> = {
  quick: "bag",
  full: "scales",
  trip: "path",
};

/** One tap on a length and they are in: the person may be standing in the store. */
export function Start({ onStart }: { onStart: (length: PauseLength) => void }) {
  const router = useRouter();
  const waiting = waitingList(useData(), useToday()).length > 0;
  const { title, lede, lengthLabel } = pauseWords.start;
  const row = (length: PauseLength) => ({
    ...lengthLabels[length],
    art: lengthArt[length],
    onPress: () => onStart(length),
  });
  return (
    <Screen title={title} lede={lede} back>
      <View style={styles.list}>
        <T as="heading">{lengthLabel}</T>
        {/* The quick one stands out: it is for someone with the thing in their hand. */}
        <Row {...row("quick")} boxed />
        <View>
          <Row {...row("full")} />
          <Row {...row("trip")} line />
        </View>
      </View>
      {waiting ? (
        <Button
          kind="quiet"
          icon="clock"
          label={waitingWords.title}
          onPress={() => router.push("/pause/waiting")}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({ list: { gap: space.m, marginTop: space.s } });
