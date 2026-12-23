/** The first two screens: who it is for, and what it is. */
import type { SpotName } from "@clearing/content";
import { onramp } from "@clearing/content/onramp";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, HelpLink, T } from "@/components";
import { Spot } from "@/components/art";
import { useStoreState } from "@/data";
import { GladePicture } from "@/screens/today/glade-picture";
import { NotDurable } from "@/screens/today/not-durable";
import { Unreadable } from "@/screens/today/unreadable";
import { useRoom } from "@/screens/today/use-room";
import { space } from "@/theme";
import type { Step } from "./view";

export const who: Step = ({ next }) => ({
  above: <Top />,
  title: onramp.who.title,
  help: onramp.who.body,
  body: <Backup />,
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

/** Someone who has been here before, and whose answers couldn't be read, is told that first. */
function Top() {
  return useStoreState().unreadable ? <Unreadable welcome /> : <GladePicture others={430} />;
}

/** Someone with a new phone, or an erased one, has been here before too. */
function Backup() {
  const router = useRouter();
  // The note at the top leads there already.
  if (useStoreState().unreadable) return null;
  return (
    <Button
      kind="quiet"
      label={onramp.who.backup}
      onPress={() => router.push("/settings/backup?from=welcome")}
    />
  );
}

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
  points: { gap: space.xl, paddingTop: space.s },
  point: { flexDirection: "row", gap: space.l },
  words: { flex: 1, gap: space.xs },
});
