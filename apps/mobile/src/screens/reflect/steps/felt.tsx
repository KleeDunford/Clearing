import { toOptions } from "@clearing/content/pause";
import { reflect } from "@clearing/content/reflect";
import { beliefsIntroduced, guessAndEnd, isQuiet } from "@clearing/core";
import type { Feeling } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Chips, Field, HelpLink, T } from "@/components";
import { useData } from "@/data";
import { space } from "@/theme";
import type { LookBack } from "../use-look-back";

const words = reflect.felt;
const FEELINGS = (Object.keys(words.feelings) as Feeling[]).map((value) => ({
  value,
  label: words.feelings[value],
}));

/**
 * How the day felt. The other two questions are about practice, so they only come up on a day that
 * had some: most evenings this is one row of words.
 */
export function FeltStep({ draft, edit }: LookBack) {
  const data = useData();
  const rated = guessAndEnd(data, draft);
  const practiced = draft.pauseIds.length + draft.sortIds.length + draft.urgesRidden > 0;
  const askWhy = beliefsIntroduced(data) && (practiced || !isQuiet(draft));
  return (
    <>
      <Chips
        label={words.body}
        options={FEELINGS}
        value={draft.feelings}
        onChange={(feelings) => edit({ feelings })}
      />
      {(askWhy || draft.beliefs.length > 0) && (
        <View style={styles.block}>
          <T as="heading">{words.reasons.title}</T>
          <Chips
            label={words.reasons.title}
            options={toOptions(words.reasons.options)}
            value={draft.beliefs}
            onChange={(beliefs) => edit({ beliefs })}
          />
        </View>
      )}
      {(practiced || draft.learned !== "") && (
        <View style={styles.block}>
          {rated && <T>{words.guess(rated.guess, rated.end)}</T>}
          <Field
            {...words.learned}
            value={draft.learned}
            onChangeText={(learned) => edit({ learned })}
            multiline
          />
        </View>
      )}
      <HelpLink />
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.m, marginTop: space.m },
});
