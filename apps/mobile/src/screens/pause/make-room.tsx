import { pauseWords } from "@clearing/content/pause";
import { dropMakeRoom, planToMakeRoom } from "@clearing/core";
import type { Id, PauseRecord } from "@clearing/core";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Field, T, useSay, Written } from "@/components";
import { commit, store, useData, useDraft } from "@/data";
import { now } from "@/services/clock";
import { gap } from "@/theme";

const words = pauseWords.makeRoom;

/**
 * It is coming home, and they said there is no empty spot for it. What would have to leave first,
 * in their words, and one tap puts that on the plan to leave.
 */
export function MakeRoom({ pauseId }: { pauseId: Id }) {
  const pause: PauseRecord | undefined = useData().pauses[pauseId];
  /** What is on the plan, in their words. */
  const plan = pause?.letGoPlan ? (pause.letGoWhat ?? "") : null;
  const [what, setWhat, draft] = useDraft(`pause:room:${pauseId}`, "");
  /** They took it off the plan again. It isn't put back behind their back. */
  const [off, setOff] = useState(false);
  useSay(plan === null ? null : words.said);
  const add = () =>
    void draft.save(what.trim() ? planToMakeRoom(store.getData(), pauseId, what, now()) : []);

  // They wrote it down and went on with "Done". It is on the plan: that is what they wrote it for.
  const leaving = useRef(() => {});
  useEffect(() => {
    leaving.current = () => {
      if (what.trim() && plan === null && !off) add();
    };
  });
  useEffect(() => () => leaving.current(), []);

  if (plan !== null)
    return (
      <View style={styles.planned}>
        <Written>{`“${plan}”`}</Written>
        <T>{words.said}</T>
        <Button
          kind="quiet"
          label={words.undo}
          onPress={() => {
            setOff(true);
            setWhat(plan);
            void commit(dropMakeRoom(store.getData(), pauseId, now()));
          }}
          style={styles.link}
        />
      </View>
    );
  return (
    <View style={styles.ask}>
      <Field
        label={words.label}
        help={words.help}
        placeholder={words.placeholder}
        value={what}
        onChangeText={(text) => {
          setOff(false);
          setWhat(text);
        }}
        maxLength={120}
        returnKeyType="done"
        onSubmitEditing={add}
      />
      <Button kind="secondary" label={words.plan} disabled={!what.trim()} onPress={add} />
    </View>
  );
}

const styles = StyleSheet.create({
  ask: { gap: gap.under },
  planned: { gap: gap.overTitle },
  link: { alignSelf: "flex-start", paddingHorizontal: 0 },
});
