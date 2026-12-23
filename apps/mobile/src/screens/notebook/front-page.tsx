import { notebookWords } from "@clearing/content/notebook";
import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Columns, Empty, Icon, Screen, spoken, T, Tap } from "@/components";
import { useData } from "@/data";
import { space, useTheme } from "@/theme";
import { MemoryEntry, NoteEntry, WordsEntry } from "./entries";
import { Example } from "./part-page";
import { entryOf, notebookOf, pageOf, PARTS } from "./parts";
import type { Notebook, Part } from "./parts";

/** The first page: the newest thing in each part, and the way to the rest. */
export function FrontPage() {
  const router = useRouter();
  const notebook = notebookOf(useData());
  const empty = PARTS.every((part) => !notebook[part].length);
  const parts = PARTS.filter((part) => !empty || part !== "memories").map((part) => (
    <PartOfPage key={part} part={part} notebook={notebook} />
  ));
  return (
    <Screen
      back
      wide={!empty}
      title={notebookWords.title}
      lede={empty ? undefined : notebookWords.lede}
    >
      {empty ? (
        <Empty
          art="notebook"
          title={notebookWords.lede}
          body={notebookWords.memories.help}
          example={<Example part="memories" />}
        >
          <Button
            label={notebookWords.memories.add}
            onPress={() => router.push(entryOf("memories", "new"))}
          />
        </Empty>
      ) : null}
      {empty ? parts : <Columns flow>{parts}</Columns>}
    </Screen>
  );
}

/** One part, with the newest thing in it. All of it opens that part. */
function PartOfPage({ part, notebook }: { part: Part; notebook: Notebook }) {
  const router = useRouter();
  const { color } = useTheme();
  const { title, help } = notebookWords[part];
  const newest = newestOf(part, notebook);
  return (
    <Tap
      onPress={() => router.push(pageOf(part))}
      accessibilityLabel={spoken(title, newest?.said || help)}
      style={[styles.part, { borderTopColor: color.line }]}
    >
      <View style={styles.heading}>
        <T as="heading" style={styles.title}>
          {title}
        </T>
        <Icon name="chevron-right" color={color.inkQuiet} />
      </View>
      {newest?.shown ?? <T tone="inkSoft">{help}</T>}
    </Tap>
  );
}

/** The newest entry of a part, to see and to hear. */
function newestOf(part: Part, notebook: Notebook): { shown: ReactNode; said: string } | null {
  if (part === "memories") {
    const [memory] = notebook.memories;
    return memory
      ? {
          shown: <MemoryEntry square memory={memory} tilt={-1} />,
          said: spoken(memory.item, memory.sentence),
        }
      : null;
  }
  if (part === "thankYous") {
    const [note] = notebook.thankYous;
    return note ? { shown: <NoteEntry note={note} />, said: note.text } : null;
  }
  const [words] = notebook[part];
  return words ? { shown: <WordsEntry words={words} />, said: words.text } : null;
}

const styles = StyleSheet.create({
  part: { borderTopWidth: 1, paddingTop: space.l, paddingBottom: space.l, gap: space.m },
  heading: { flexDirection: "row", alignItems: "center", gap: space.s },
  title: { flex: 1 },
});
