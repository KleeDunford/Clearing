import { notebookWords } from "@clearing/content/notebook";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Empty, Screen } from "@/components";
import type { SpotName } from "@/components/art";
import { SteadyPage } from "@/components/steady";
import { useData } from "@/data";
import { space, useTheme } from "@/theme";
import { MemoryEntry, NoteEntry, WordsEntry } from "./entries";
import { entryOf, notebookOf } from "./parts";
import type { Part } from "./parts";

/** How many come at a time. Photos are heavy, and so is a very long page. */
const AT_ONCE = 12;

const ART: Record<Part, SpotName> = {
  memories: "window",
  reframe: "notebook",
  rule: "path",
  thankYous: "spring",
};

/** One part of the notebook, newest first. */
export function PartPage({ part }: { part: Part }) {
  const router = useRouter();
  const { color } = useTheme();
  const entries = notebookOf(useData())[part];
  const [shown, setShown] = useState(AT_ONCE);
  const words = notebookWords[part];
  const write =
    part === "thankYous"
      ? null
      : {
          label: notebookWords[part].add,
          start: () => router.push(entryOf(part, "new")),
          open: (id: string) => router.push(entryOf(part, id)),
        };

  if (!entries.length)
    return (
      <Screen back backTo="/notebook" title={words.title}>
        <Empty art={ART[part]} body={words.empty}>
          {write ? <Button label={write.label} onPress={write.start} /> : null}
        </Empty>
      </Screen>
    );

  return (
    <SteadyPage>
      <Screen
        back
        backTo="/notebook"
        title={words.title}
        lede={words.help}
        footer={write ? <Button label={write.label} onPress={write.start} /> : undefined}
      >
        <View>
          {entries.slice(0, shown).map((entry, i) => (
            <View
              key={entry.id}
              style={[styles.entry, i > 0 && { borderTopWidth: 1, borderTopColor: color.line }]}
            >
              {"sentence" in entry ? (
                <MemoryEntry
                  memory={entry}
                  tilt={i % 2 ? 1 : -1}
                  onPress={() => write?.open(entry.id)}
                />
              ) : "kind" in entry ? (
                <WordsEntry words={entry} onPress={() => write?.open(entry.id)} />
              ) : (
                <NoteEntry note={entry} />
              )}
            </View>
          ))}
        </View>
        {entries.length > shown ? (
          <Button
            kind="secondary"
            label={notebookWords.older}
            onPress={() => setShown(shown + AT_ONCE)}
          />
        ) : null}
      </Screen>
    </SteadyPage>
  );
}

const styles = StyleSheet.create({ entry: { paddingVertical: space.m } });
