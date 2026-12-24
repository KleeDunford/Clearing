import type { CourseCard, CourseDay } from "@clearing/content/course";
import { learnWords } from "@clearing/content/learn";
import type { PageAgain as Again } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, T, Written } from "@/components";
import { Plate } from "@/components/art";
import { LessonCard } from "@/screens/course/card";
import { gap, space, useDrawing } from "@/theme";
import { ownDrawing } from "./lessons";

const nothing = () => {};

/**
 * Once every lesson is read: one page of them a week, to read right here, or something they wrote
 * on one, with its question. The way to the whole lesson is under it.
 */
export function PageAgain({ day, card, wrote }: Again<CourseDay>) {
  const router = useRouter();
  const asked = questionOf(card, wrote?.id);
  return (
    <View style={styles.page}>
      <Plate name={card.spot ?? ownDrawing(day)} height={useDrawing().page} />
      <View style={styles.words}>
        <T as="small" tone="inkSoft">
          {learnWords.again.from(day.title)}
        </T>
        <T as="title" level={2}>
          {asked ?? card.title}
        </T>
      </View>
      {wrote ? (
        <Written ruled>{wrote.text}</Written>
      ) : (
        <LessonCard
          card={card}
          blocks={card.blocks}
          answers={{}}
          told={new Map()}
          onAnswer={nothing}
          onType={nothing}
          onTool={nothing}
          game={null}
        />
      )}
      <Button
        kind="quiet"
        label={learnWords.again.open}
        onPress={() => router.navigate(`/course/${day.id}`)}
        style={styles.open}
      />
    </View>
  );
}

const questionOf = (card: CourseCard, id: string | undefined) => {
  const block = card.blocks.find((b) => b.type === "write" && b.id === id);
  return block?.type === "write" ? block.label : undefined;
};

const styles = StyleSheet.create({
  page: { gap: space.l },
  words: { gap: gap.under },
  // Words alone, so they start where the other words do.
  open: { alignSelf: "flex-start", paddingHorizontal: 0 },
});
