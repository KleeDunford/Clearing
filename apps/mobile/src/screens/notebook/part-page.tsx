import { kitWords } from "@clearing/content/kit";
import { notebookWords } from "@clearing/content/notebook";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Empty, List, Screen, Written } from "@/components";
import type { SpotName } from "@/components/art";
import { useData, useIsLeft } from "@/data";
import { space } from "@/theme";
import { MemoryEntry, NoteEntry, RuleEntry, ThoughtEntry } from "./entries";
import { entryOf, notebookOf } from "./parts";
import type { OwnPart, Part } from "./parts";

/** How many come at a time. Photos are heavy, and so is a very long page. */
const AT_ONCE = 12;

const ART: Record<Part, SpotName> = {
  memories: "photo",
  reframe: "page",
  rule: "page",
  thankYous: "letter",
};

/** One part of the notebook, newest first. */
export function PartPage({ part }: { part: Part }) {
  const router = useRouter();
  const entries = notebookOf(useData())[part];
  const [shown, setShown] = useState(AT_ONCE);
  const words = notebookWords[part];
  const isLeft = useIsLeft(`notebook:${part}:new`);
  const write =
    part === "thankYous"
      ? null
      : {
          label: isLeft ? kitWords.draft.goOn : notebookWords[part].add,
          start: () => router.push(entryOf(part, "new")),
        };
  const open = (id: string) => () => router.push(entryOf(part as OwnPart, id));

  if (!entries.length)
    return (
      <Screen back backTo="/notebook" title={words.title}>
        <Empty
          art={ART[part]}
          title={notebookWords.nothing}
          body={words.empty}
          example={part === "thankYous" ? undefined : <Example part={part} />}
        >
          {write ? <Button label={write.label} onPress={write.start} /> : null}
        </Empty>
      </Screen>
    );

  return (
    <Screen
      back
      backTo="/notebook"
      wide
      title={words.title}
      lede={words.help}
      footer={write ? <Button label={write.label} onPress={write.start} /> : undefined}
    >
      <List columns>
        {entries.slice(0, shown).map((entry, i) => (
          <View key={"from" in entry ? entry.from.id : entry.id} style={styles.entry}>
            {"sentence" in entry ? (
              <MemoryEntry memory={entry} tilt={i % 2 ? 1 : -1} onPress={open(entry.id)} />
            ) : "from" in entry ? (
              <ThoughtEntry
                thought={entry}
                onPress={
                  entry.from.collection === "ownWords"
                    ? open(entry.from.id)
                    : () => router.push(`/reflect/${entry.on}`)
                }
              />
            ) : "kind" in entry ? (
              <RuleEntry rule={entry} onPress={open(entry.id)} />
            ) : (
              <NoteEntry note={entry} />
            )}
          </View>
        ))}
      </List>
      {entries.length > shown ? (
        <Button
          kind="secondary"
          label={notebookWords.older}
          onPress={() => setShown(shown + AT_ONCE)}
        />
      ) : null}
    </Screen>
  );
}

/** One entry the way it could look, for a part with nothing in it. */
export function Example({ part }: { part: OwnPart }) {
  if (part === "memories")
    return <MemoryEntry memory={{ ...notebookWords.memories.example, photoId: null }} tilt={-1} />;
  return <Written ruled>{notebookWords[part].example}</Written>;
}

const styles = StyleSheet.create({ entry: { paddingVertical: space.m } });
