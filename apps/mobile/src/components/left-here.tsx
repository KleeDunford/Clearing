import { kitWords } from "@clearing/content/kit";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import type { PageDraft } from "@/data";
import { space } from "@/theme";
import { useSay } from "./announce";
import { Button } from "./button";
import { T } from "./text";

const words = kitWords.draft;

/**
 * Says that what they typed another time is here again, and lets them start over. Nothing is drawn
 * when nothing came back. Put it right under the title, over the first field.
 *
 *   const [text, setText, draft] = useDraft("notebook:rule:new", "");
 *   <LeftHere draft={draft} />
 */
export function LeftHere({ draft }: { draft: Pick<PageDraft, "back" | "changed" | "drop"> }) {
  // From when the page opened: after that they are typing, and it is no news.
  const [back] = useState(draft.back);
  /** What puts it back, once they have started over. */
  const [undo, setUndo] = useState<(() => void) | null>(null);
  // Something new is typed by now, and putting the old words back would write over it.
  const late = undo && draft.changed;
  const said = !back || late ? null : undo ? words.cleared : words.back;
  useSay(said);
  if (!said) return null;
  const press = () => {
    if (undo) {
      undo();
      return setUndo(null);
    }
    const putBack = draft.drop();
    setUndo(() => putBack);
  };
  return (
    <View style={styles.row}>
      <T as="small" tone="inkSoft" style={styles.words}>
        {said}
      </T>
      <Button
        kind="quiet"
        label={undo ? words.putBack : words.startOver}
        onPress={press}
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: space.l },
  words: { flexShrink: 1 },
  button: { paddingHorizontal: 0, minHeight: 48 },
});
