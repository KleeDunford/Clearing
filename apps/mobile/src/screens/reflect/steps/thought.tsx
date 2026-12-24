import { history } from "@clearing/content/history";
import { reflect } from "@clearing/content/reflect";
import { lineToKeep } from "@clearing/content/reframes";
import { dontShowAgain, lineInTurn, showAgain } from "@clearing/core";
import type { PastThought } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Field, More, say, T, TickList, Written } from "@/components";
import { commit, store } from "@/data";
import { GreyLink } from "@/screens/notebook/grey-link";
import { now } from "@/services/clock";
import { gap } from "@/theme";
import type { LookBack } from "../use-look-back";
import { dateName } from "../when";

const words = reflect.thought;
const KEEP = [{ value: "keep", label: words.keep }] as const;

/** One question to answer, and something to read. All of it is optional. */
export function ThoughtStep({ draft, question, past, edit }: LookBack) {
  const [reading] = useState(() => lineInTurn(store.getData(), draft, () => words.readings));
  return (
    <>
      <Field
        multiline
        asked
        label={question ?? history.day.thought}
        value={draft.reframe}
        // The question goes with its answer, wherever that is read again.
        onChangeText={(reframe) => edit({ reframe, question })}
      />
      {draft.reframe.trim() ? (
        <TickList
          label={words.over}
          options={KEEP}
          value={draft.keepThought ? ["keep"] : []}
          onChange={(kept) => edit({ keepThought: kept.length > 0 })}
        />
      ) : null}
      {past && <Kept past={past} date={draft.id} />}
      <More label={words.read}>
        <Written>{reading}</Written>
      </More>
    </>
  );
}

/** Something they chose to read again, and the way to stop that, right next to it. */
function Kept({ past, date }: { past: PastThought; date: string }) {
  const [gone, setGone] = useState(false);
  if (gone)
    return (
      <View style={styles.past}>
        <T as="small" tone="inkSoft">
          {words.notAgainDone}
        </T>
        <GreyLink
          label={reflect.putBack}
          onPress={() => {
            setGone(false);
            void commit(showAgain(store.getData(), past, now()));
          }}
        />
      </View>
    );
  return (
    <View style={styles.past}>
      <T as="small" tone="inkSoft">
        {words.past(dateName(past.on, date))}
      </T>
      {past.question ? <T>{past.question}</T> : null}
      <Written>{lineToKeep(past.text)}</Written>
      <GreyLink
        label={words.notAgain}
        onPress={() => {
          setGone(true);
          say(words.notAgainDone);
          void commit(dontShowAgain(store.getData(), past, now()));
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ past: { gap: gap.overTitle, marginTop: gap.under } });
