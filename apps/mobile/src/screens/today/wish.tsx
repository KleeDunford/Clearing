import { letterWords } from "@clearing/content/safety";
import { hopeOf, settingsOf, showsHope } from "@clearing/core";
import type { DateKey, letterOnToday } from "@clearing/core";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Icon, T, Tap } from "@/components";
import { useData } from "@/data";
import { HopeLine } from "@/screens/reframes/hope-note";
import { useOpen } from "@/screens/tools/use-open";
import { space, useTheme } from "@/theme";

/**
 * What they are here for, every day under the greeting: what they would like at home, in their own
 * words, until they take it away, and the day in their letter until it has passed. Nothing counts
 * the days.
 */
export function Wish({
  today,
  letter,
}: {
  today: DateKey;
  /** Null without one, and when something else on Today says its day. */
  letter: ReturnType<typeof letterOnToday>;
}) {
  const data = useData();
  const there = !!hopeOf(data);
  // Taken away, there is a way to put it back until they leave.
  const [was, setWas] = useState(there);
  if (there && !was) setWas(true);
  useFocusEffect(useCallback(() => () => setWas(false), []));
  const hope = there ? showsHope(data) : was;
  if (!hope && !letter) return null;
  const day =
    letter &&
    (settingsOf(data).discreet
      ? letterWords.quiet.day(letter.day, today)
      : letterWords.day(letter.from, letter.day, today));
  return (
    <View style={styles.wish}>
      {hope ? <HopeLine /> : null}
      {day ? <LetterDay text={day} /> : null}
    </View>
  );
}

function LetterDay({ text }: { text: string }) {
  const open = useOpen();
  const { color } = useTheme();
  return (
    <Tap onPress={() => open("/safety/letter")} style={styles.day}>
      <T as="strong" style={styles.words}>
        {text}
      </T>
      <Icon name="chevron-right" size={20} color={color.inkQuiet} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  wish: { gap: space.s, marginTop: space.xs },
  // A line of the page, with a press as tall as any other: it reaches into the space round it.
  day: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
    paddingVertical: 10,
    marginVertical: -6,
  },
  words: { flexShrink: 1 },
});
