import { lengthLabels, pauseWords, waitingWords } from "@clearing/content/pause";
import { waitingList } from "@clearing/core";
import type { PauseLength } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, LinkRow, Screen, T } from "@/components";
import { Spot } from "@/components/art";
import type { SpotName } from "@/components/art";
import { useData, useToday } from "@/data";
import { space } from "@/theme";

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
    title: lengthLabels[length].label,
    detail: lengthLabels[length].detail,
    art: <Spot name={lengthArt[length]} size={56} />,
    onPress: () => onStart(length),
  });
  return (
    <Screen title={title} lede={lede} back>
      <View style={styles.list}>
        <T as="heading">{lengthLabel}</T>
        {/* The quick one stands out: it is for someone with the thing in their hand. */}
        <LinkRow {...row("quick")} boxed />
        <View>
          <LinkRow {...row("full")} first />
          <LinkRow {...row("trip")} />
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
