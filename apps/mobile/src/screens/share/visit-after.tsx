import { finishVisit } from "@clearing/core/share";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Field, LeftHere, Line, Lines, say, Screen } from "@/components";
import { Spot } from "@/components/art";
import { store, useDraft } from "@/data";
import { now } from "@/services/clock";
import { gap, space, useDrawing } from "@/theme";
import { useTheirWords } from "./words";

/** After a visit or a week: one line for the next one, or nothing. Either way the plan is put away. */
export function AfterVisit({
  onBack,
  onKept,
  onNotYet,
}: {
  /** Left out when this page is where they came in. */
  onBack?: () => void;
  onKept: () => void;
  onNotYet: () => void;
}) {
  const router = useRouter();
  const { visit, today } = useTheirWords();
  const words = visit.after;
  const { spot } = useDrawing();
  const [note, setNote, draft] = useDraft("visit:after", "");
  const finish = (text: string) => draft.save(finishVisit(store.getData(), text, now()));
  const keep = () => {
    void finish(note);
    say(words.saved);
    onKept();
  };
  const skip = () => {
    void finish("");
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };
  return (
    <Screen title={words.title} back={onBack ?? true}>
      <Spot name="twoCups" size={spot} trim />
      <LeftHere draft={draft} />
      <Field
        multiline
        label={words.field}
        placeholder={words.placeholder}
        value={note}
        onChangeText={setNote}
      />
      <View style={styles.buttons}>
        <Button label={words.save} needs={!note.trim() && words.needs} onPress={keep} />
        <Button kind="secondary" label={words.skip} onPress={skip} />
        <Button kind="quiet" label={words.notYet} onPress={onNotYet} />
      </View>
      <View style={styles.fight}>
        <Lines>
          <Line spot="wave" {...today.fight} onPress={() => router.push("/share/fight")} />
        </Lines>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  buttons: { gap: space.s + 2 },
  fight: { marginTop: gap.group - space.l },
});
