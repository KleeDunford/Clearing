import { history } from "@clearing/content/history";
import { notebookWords } from "@clearing/content/notebook";
import { patternWords } from "@clearing/content/patterns";
import { openPage, ownWordsOn } from "@clearing/core";
import type { Data } from "@clearing/core";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Columns, Line, Lines, scaleOf, Screen, T, Taped } from "@/components";
import { Ruled } from "@/components/art";
import type { SpotName } from "@/components/art";
import { useData } from "@/data";
import { DayPaper } from "@/screens/history/day-paper";
import { gap, space, type, useTheme, useWide } from "@/theme";
import { MemoryEntry } from "./entries";
import { entryOf, notebookOf, pageOf } from "./parts";

interface Row {
  title: string;
  /** The newest thing in it, in their own words. */
  own?: string;
  spot: SpotName;
  to: Href;
}

/** The first page: the last day they wrote about, in their own words, and the way to the rest. */
export function FrontPage() {
  const data = useData();
  const router = useRouter();
  const { wide } = useWide();
  const book = notebookOf(data);
  const page = openPage(data);
  const [memory] = book.memories;
  const blank = !page && Object.values(book).every((part) => !part.length);
  // With no day yet the memory is the page. On a wide screen there is room for both.
  const shown = memory && (wide || !page) ? memory : null;
  if (blank) return <BlankPage />;
  return (
    <Screen title={notebookWords.title} wide>
      <Columns>
        <View style={styles.papers}>
          {page ? (
            <DayPaper
              day={page.day}
              covered={page.covered}
              onPress={() => router.push(`/reflect/${page.day.id}`)}
            />
          ) : null}
          {shown ? (
            <MemoryEntry
              memory={shown}
              tilt={page ? 1 : -1}
              square
              onPress={() => router.push(entryOf("memories", shown.id))}
            />
          ) : null}
        </View>
        <Lines label={notebookWords.title}>
          {rowsOf(data, [shown?.sentence || shown?.item, page && ownWordsOn(page.day)]).map(
            ({ title, own, spot, to }) => (
              <Line
                key={title}
                title={title}
                own={own}
                spot={spot}
                onPress={() => router.push(to)}
              />
            ),
          )}
        </Lines>
      </Columns>
    </Screen>
  );
}

/**
 * The days first, then what they put in themselves, and Patterns last. A row has the newest words in
 * it, unless they are on the page already (`shown`).
 */
function rowsOf(data: Data, shown: (string | null | undefined)[]): Row[] {
  const { memories, reframe, rule, thankYous } = notebookWords;
  const book = notebookOf(data);
  const newest = (all: (string | undefined)[]) =>
    all.find((words) => words && !shown.includes(words));
  return [
    { title: history.title, spot: "notebook", to: "/history" },
    {
      title: memories.title,
      own: newest(book.memories.map(({ sentence, item }) => sentence || item)),
      spot: "photo",
      to: pageOf("memories"),
    },
    {
      title: reframe.title,
      own: newest(book.reframe.map(({ notAgain, text }) => (notAgain ? "" : text))),
      spot: "page",
      to: pageOf("reframe"),
    },
    {
      title: rule.title,
      own: newest(book.rule.map(({ text }) => text)),
      spot: "door",
      to: pageOf("rule"),
    },
    // The notes come from the clearing, so they have no row before there is one.
    ...(book.thankYous.length
      ? [{ title: thankYous.title, spot: "letter" as const, to: pageOf("thankYous") }]
      : []),
    { title: patternWords.title, spot: "calendar", to: "/patterns" },
  ];
}

/** Nothing in it yet: a page that is theirs, and not a list of what is missing. */
function BlankPage() {
  const router = useRouter();
  const { textScale } = useTheme();
  const { blank, memories } = notebookWords;
  const line = type.written.line * scaleOf("written", textScale);
  return (
    <Screen title={notebookWords.title}>
      <Taped tilt={-1} style={styles.blank}>
        <Ruled line={line} least={5}>
          <T as="written">{blank}</T>
        </Ruled>
      </Taped>
      <View style={styles.buttons}>
        <Button label={history.empty.button} onPress={() => router.push("/reflect/today")} />
        <Button
          kind="quiet"
          label={memories.add}
          onPress={() => router.push(entryOf("memories", "new"))}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  papers: { gap: gap.group },
  blank: { paddingHorizontal: space.xl, paddingVertical: space.xl },
  buttons: { gap: space.s, marginTop: space.m },
});
