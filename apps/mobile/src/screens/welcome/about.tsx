import type { SpotName } from "@clearing/content";
import { onramp } from "@clearing/content/onramp";
import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { Spot } from "@/components/art";
import { NotDurable } from "@/screens/today/not-durable";
import { space, useDrawing } from "@/theme";
import type { Step } from "./step";

/** What Clearing is, and how long this takes. Someone who wants none of it goes to Today from here. */
export const about: Step = ({ draft, next, stop, canLeave }) => {
  const audience = draft.audience ?? "me";
  const words = onramp.about[audience];
  return {
    title: words.title,
    children: <Points points={words.points} next={words.next} />,
    next: { label: words.button, onPress: () => next() },
    skip:
      audience === "me" && !canLeave ? { label: onramp.about.skipAll, onPress: stop } : undefined,
  };
};

const ART: SpotName[] = ["seedling", "key", "notebook"];

/** `next`: what comes after this page and how long it takes, by the button that leads there. */
function Points({ points, next }: { points: { title: string; text: string }[]; next: string }) {
  const { card } = useDrawing();
  return (
    <View style={styles.points}>
      {points.map((point, i) => (
        <View key={point.title} style={styles.point}>
          <Spot name={ART[i] ?? "seedling"} size={card} />
          <View style={styles.words}>
            <T as="strong">{point.title}</T>
            <T tone="inkSoft">{point.text}</T>
          </View>
        </View>
      ))}
      {next ? <T as="strong">{next}</T> : null}
      <NotDurable />
    </View>
  );
}

const styles = StyleSheet.create({
  points: { gap: space.xl },
  point: { flexDirection: "row", gap: space.l },
  words: { flex: 1, gap: space.xs },
});
