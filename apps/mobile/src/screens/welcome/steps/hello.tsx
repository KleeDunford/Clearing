/** The first two screens: who it is for, and what it is. */
import type { SpotName } from "@clearing/content";
import { onramp } from "@clearing/content/onramp";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Button, HelpLink, T } from "@/components";
import { Spot } from "@/components/art";
import { GladePicture } from "@/screens/today/glade-picture";
import { NotDurable } from "@/screens/today/not-durable";
import { space, useTheme } from "@/theme";
import type { Step } from "./view";

export const who: Step = ({ next }) => ({
  above: <GladePicture share={0.33} />,
  title: onramp.who.title,
  help: onramp.who.body,
  footer: (
    <>
      <Button label={onramp.who.me} onPress={() => next({ audience: "me" })} />
      <Button
        label={onramp.who.supporter}
        kind="secondary"
        onPress={() => next({ audience: "supporter" })}
      />
    </>
  ),
});

export const about: Step = ({ draft, next }) => {
  const words = onramp.about[draft.audience ?? "me"];
  return {
    title: words.title,
    body: <Points points={words.points} />,
    footer: <Button label={words.button} onPress={() => next()} />,
  };
};

const ART: SpotName[] = ["seedling", "hands", "notebook"];

function Points({ points }: { points: { title: string; text: string }[] }) {
  const { textScale } = useTheme();
  // With big words on a small phone, the words need the whole width.
  const drawn = useWindowDimensions().width / textScale >= 340;
  return (
    <View style={styles.points}>
      {points.map((point, i) => (
        <View key={point.title} style={styles.point}>
          {drawn && <Spot name={ART[i] ?? "seedling"} size={68} />}
          <View style={styles.words}>
            <T as="strong">{point.title}</T>
            <T tone="inkSoft">{point.text}</T>
          </View>
        </View>
      ))}
      <NotDurable />
      <HelpLink label={onramp.about.help} />
    </View>
  );
}

const styles = StyleSheet.create({
  points: { gap: space.xl, paddingTop: space.s },
  point: { flexDirection: "row", gap: space.l },
  words: { flex: 1, gap: space.xs },
});
