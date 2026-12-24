import { kitWords } from "@clearing/content/kit";
import { reframeWords } from "@clearing/content/reframes";
import type { Belief, ReframeCard } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Button, Field, Screen, T, Taped, useSay, Written } from "@/components";
import { useDraft } from "@/data";
import { space } from "@/theme";
import { wordsToKeep } from "./keep";

/** After "This one helps": the line of that card, to put in the notebook as it is or in their way. */
export function Helped({
  card,
  belief,
  last,
  kept,
  onKept,
  onBack,
  onDone,
}: {
  card: ReframeCard;
  belief: Belief | null;
  /** Nothing comes after this page. */
  last: boolean;
  /** What went into the notebook. It is held above, so that Back comes to the line that is there. */
  kept: string | null;
  onKept: (text: string) => void;
  onBack: () => void;
  onDone: () => void;
}) {
  const words = reframeWords.helped;
  const [own, setOwn, draft] = useDraft(`reframes:own:${card.id}`, "");
  useSay(kept === null ? null : reframeWords.saved);
  const keep = () => {
    const text = own.trim() || card.keep;
    void draft.save(wordsToKeep(text, belief));
    onKept(text);
  };
  const done = () => {
    // Words they went to the trouble of writing are kept, whichever button they press.
    if (kept === null && own.trim()) keep();
    onDone();
  };
  return (
    <Screen
      title={kept === null ? words.title : reframeWords.written.title}
      back={onBack}
      sheet
      footer={
        <>
          {kept === null ? <Button label={reframeWords.save} onPress={keep} /> : null}
          <Button
            kind={kept === null ? "quiet" : "primary"}
            label={last ? reframeWords.kept.done : kitWords.next}
            onPress={done}
          />
        </>
      }
    >
      <View style={styles.page}>
        <Taped style={styles.note}>
          <Written>{`“${kept ?? card.keep}”`}</Written>
        </Taped>
        {kept === null ? (
          <Field
            label={words.ownLabel}
            help={words.ownHelp}
            value={own}
            onChangeText={setOwn}
            maxLength={300}
            multiline
          />
        ) : (
          <T>{words.ownHelp}</T>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { gap: space.xl },
  note: { padding: space.l },
});
