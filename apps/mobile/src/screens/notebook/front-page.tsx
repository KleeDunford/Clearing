import { notebookWords } from "@clearing/content/notebook";
import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Empty, Icon, Screen, T, Tap } from "@/components";
import { useData } from "@/data";
import { space, useTheme } from "@/theme";
import { MemoryEntry, NoteEntry, WordsEntry } from "./entries";
import { entryOf, notebookOf, pageOf, PARTS } from "./parts";
import type { Notebook, Part } from "./parts";

/** The first page: the newest thing in each part, and the way to the rest. */
export function FrontPage() {
  const router = useRouter();
  const notebook = notebookOf(useData());
  const empty = PARTS.every((part) => !notebook[part].length);
  return (
    <Screen back title={notebookWords.title} lede={empty ? undefined : notebookWords.lede}>
      {empty ? (
        <Empty art="notebook" title={notebookWords.lede} body={notebookWords.memories.help}>
          <Button
            label={notebookWords.memories.add}
            onPress={() => router.push(entryOf("memories", "new"))}
          />
        </Empty>
      ) : null}
      {PARTS.filter((part) => !empty || part !== "memories").map((part) => (
        <PartOfPage key={part} part={part}>
          <Newest notebook={notebook} part={part} />
        </PartOfPage>
      ))}
    </Screen>
  );
}

function PartOfPage({ part, children }: { part: Part; children: ReactNode }) {
  const router = useRouter();
  const { color } = useTheme();
  return (
    <View style={[styles.part, { borderTopColor: color.line }]}>
      <Tap
        onPress={() => router.push(pageOf(part))}
        accessibilityLabel={notebookWords[part].title}
        style={styles.heading}
      >
        <T as="heading" style={styles.title}>
          {notebookWords[part].title}
        </T>
        <Icon name="chevron-right" color={color.inkQuiet} />
      </Tap>
      {children}
    </View>
  );
}

function Newest({ notebook, part }: { notebook: Notebook; part: Part }) {
  const router = useRouter();
  const [memory] = notebook.memories;
  const [note] = notebook.thankYous;
  if (part === "memories" && memory)
    return (
      <MemoryEntry
        memory={memory}
        tilt={-1}
        onPress={() => router.push(entryOf("memories", memory.id))}
      />
    );
  if (part === "thankYous" && note) return <NoteEntry note={note} />;
  if ((part === "reframe" || part === "rule") && notebook[part][0]) {
    const [words] = notebook[part];
    return <WordsEntry words={words} onPress={() => router.push(entryOf(part, words.id))} />;
  }
  return <T tone="inkSoft">{notebookWords[part].help}</T>;
}

const styles = StyleSheet.create({
  part: { borderTopWidth: 1, paddingTop: space.s, gap: space.xs },
  heading: { flexDirection: "row", alignItems: "center", gap: space.s },
  title: { flex: 1 },
});
