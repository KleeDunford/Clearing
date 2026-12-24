import { reflect } from "@clearing/content/reflect";
import { lineToKeep } from "@clearing/content/reframes";
import {
  dontShowAgain,
  kindBeforeThought,
  lineInTurn,
  pastThought,
  showAgain,
} from "@clearing/core";
import type { PastThought, ReflectionDraft } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Field, More, say, T, TickList, Written } from "@/components";
import { commit, store, useData } from "@/data";
import { GreyLink } from "@/screens/notebook/grey-link";
import { now } from "@/services/clock";
import { gap } from "@/theme";
import type { LookBack } from "../use-look-back";
import { dateName } from "../when";

const words = reflect.thought;
const KEEP = [{ value: "keep", label: words.keep }] as const;

/** Tonight's question. It stays the same while they answer it. */
export const useQuestion = (draft: ReflectionDraft) =>
  lineInTurn(useData(), draft, words.questions, kindBeforeThought);

/** One kinder thought: room to answer the question, and something to read. All of it is optional. */
export function ThoughtStep({ draft, edit }: LookBack) {
  const question = useQuestion(draft);
  const [past] = useState(() => pastThought(store.getData(), draft.id));
  const [reading] = useState(() =>
    lineInTurn(store.getData(), draft, () => words.readings, kindBeforeThought),
  );
  return (
    <>
      <Field
        multiline
        asked
        label={question}
        value={draft.reframe}
        onChangeText={(reframe) => edit({ reframe })}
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
