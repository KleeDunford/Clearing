import type { SpotName } from "@clearing/content";
import { onramp } from "@clearing/content/onramp";
import { StyleSheet, View } from "react-native";
import { HelpLink, T } from "@/components";
import { Spot } from "@/components/art";
import { NotDurable } from "@/screens/today/not-durable";
import { space, useRoom } from "@/theme";
import type { Step } from "./step";

/** What Clearing is, and how long this takes. Someone who wants none of it goes to Today from here. */
export const about: Step = ({ draft, next, stop, canLeave }) => {
  const audience = draft.audience ?? "me";
  const words = onramp.about[audience];
  return {
    title: words.title,
    help: words.lede || undefined,
    children: <Points points={words.points} />,
    next: { label: words.button, onPress: () => next() },
    skip:
      audience === "me" && !canLeave ? { label: onramp.about.skipAll, onPress: stop } : undefined,
  };
};

const ART: SpotName[] = ["seedling", "hands", "notebook"];

function Points({ points }: { points: { title: string; text: string }[] }) {
  // With big words on a small phone, the words need the whole width.
  const drawn = useRoom().width >= 340;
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
  points: { gap: space.xl },
  point: { flexDirection: "row", gap: space.l },
  words: { flex: 1, gap: space.xs },
});
