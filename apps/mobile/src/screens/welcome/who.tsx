import { onramp } from "@clearing/content/onramp";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Screen, T } from "@/components";
import { useStoreState } from "@/data";
import { Forest } from "@/screens/glade/art/forest";
import { Unreadable } from "@/screens/today/unreadable";
import { gap, space, useRoom } from "@/theme";
import type { Onramp } from "./use-onramp";

const words = onramp.who;
/** What the words and the buttons need under the picture, which gives way to them. */
const UNDER = 452;

/** The very first screen: the place itself, and one question. */
export function Who({ run }: { run: Onramp }) {
  const router = useRouter();
  const { scale } = useRoom();
  const { unreadable } = useStoreState();
  const over = (height: number) =>
    Math.round(Math.min(Math.max(height - UNDER * scale, height * 0.14), height * 0.56, 560));
  return (
    <Screen
      testID="welcome"
      hero={
        unreadable
          ? undefined
          : ({ beside, height }) =>
              beside ? <Forest height={height} torn="right" /> : <Forest height={over(height)} />
      }
      textSize
      // From Today there is a way back to it.
      onClose={run.canLeave ? run.stop : undefined}
    >
      <View style={styles.page}>
        {/* Someone who has been here before, and whose answers couldn't be read, is told that first. */}
        {unreadable ? <Unreadable welcome /> : null}
        <View style={styles.words}>
          <T as="label" tone="brand">
            {words.name}
          </T>
          <T as="title">{words.title}</T>
          <T tone="inkSoft">{words.body}</T>
        </View>
        <View style={styles.answers}>
          <Button label={words.me} onPress={() => run.next({ audience: "me" })} />
          <Button
            label={words.supporter}
            kind="secondary"
            onPress={() => run.next({ audience: "supporter" })}
          />
        </View>
        <View>
          {run.canLeave ? null : (
            <Button kind="quiet" label={words.tempted} onPress={run.tempted} />
          )}
          {/* The note at the top leads there already. */}
          {unreadable ? null : (
            <Button
              kind="quiet"
              label={words.backup}
              onPress={() => router.push("/settings/backup?from=welcome")}
            />
          )}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { gap: space.l + 2 },
  words: { gap: gap.under },
  answers: { gap: space.s + 2 },
});
