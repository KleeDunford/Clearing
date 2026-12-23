import { lengthLabels, pauseWords, waitingWords } from "@clearing/content/pause";
import { waitingList } from "@clearing/core";
import type { PauseLength } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Button, Icon, Screen, T, Tap } from "@/components";
import { Spot } from "@/components/art";
import type { SpotName } from "@/components/art";
import { useData, useToday } from "@/data";
import { radius, space, useTheme } from "@/theme";

export const lengthArt: Record<PauseLength, SpotName> = {
  quick: "bag",
  full: "scales",
  trip: "path",
};
const LENGTHS = Object.keys(lengthArt) as PauseLength[];

/** One tap on a length and they are in: the person may be standing in the store. */
export function Start({ onStart }: { onStart: (length: PauseLength) => void }) {
  const router = useRouter();
  const { color, textScale } = useTheme();
  // Words before pictures, when large text leaves little room for both.
  const room = useWindowDimensions().width / textScale;
  const art = room < 260 ? 0 : room < 360 ? 48 : 72;
  const waiting = waitingList(useData(), useToday()).length > 0;
  const { title, lede, lengthLabel } = pauseWords.start;
  return (
    <Screen title={title} lede={lede} back>
      <View style={styles.list}>
        <T as="strong">{lengthLabel}</T>
        {LENGTHS.map((length) => {
          const { label, detail } = lengthLabels[length];
          return (
            <Tap
              key={length}
              onPress={() => onStart(length)}
              accessibilityLabel={`${label}. ${detail}`}
              style={[
                styles.choice,
                // The quick one stands out: it is for someone with the thing in their hand.
                length === "quick"
                  ? { backgroundColor: color.brandWash, borderColor: color.brand }
                  : { backgroundColor: color.card, borderColor: color.line },
              ]}
            >
              {art ? <Spot name={lengthArt[length]} size={art} /> : null}
              <View style={styles.words}>
                <T as="heading" accessibilityRole={undefined}>
                  {label}
                </T>
                <T as="small" tone="inkSoft">
                  {detail}
                </T>
              </View>
              <Icon name="chevron-right" color={color.inkQuiet} />
            </Tap>
          );
        })}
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

const styles = StyleSheet.create({
  list: { gap: space.m, marginTop: space.s },
  choice: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    borderRadius: radius.card,
    borderWidth: 1,
    paddingVertical: space.l,
    paddingHorizontal: space.l,
  },
  words: { flex: 1, gap: 2 },
});
