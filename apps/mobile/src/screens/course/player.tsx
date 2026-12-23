import type { CourseCard, CourseDay, ToolRoute } from "@clearing/content/course";
import { lessonWords } from "@clearing/content/learn";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Flow, T } from "@/components";
import { Spot } from "@/components/art";
import { Settle } from "@/components/motion";
import { space } from "@/theme";
import { LessonCard, lessonTool } from "./card";
import { Ending, EndingFooter } from "./ending";
import { GameFooter, LastCardFooter } from "./footer";
import { useLesson } from "./use-lesson";
import { useSortGame } from "./use-sort-game";

/** A card with something to answer needs the room more than the drawing does. */
const asks = (card: CourseCard) => card.blocks.some((block) => "id" in block);

/** Plays one lesson, a card at a time. Every question can be left: the main button moves on. */
export function LessonPlayer({ day }: { day: CourseDay }) {
  const router = useRouter();
  const { index, answers, answer, goTo, finish, finished, rereading } = useLesson(day);
  const card = day.cards[index]!;
  const game = useSortGame(card, answers, answer);
  const isLast = index === day.cards.length - 1;
  const tool = isLast ? lessonTool(card) : undefined;

  const leave = () => (router.canGoBack() ? router.back() : router.replace("/learn"));
  const next = () => goTo(index + 1);

  if (finished && !rereading)
    return (
      <Flow
        step="end"
        progress={1}
        onClose={leave}
        above={
          <View style={styles.settle}>
            <Settle>
              <Spot name={card.spot ?? "seedling"} size={132} />
            </Settle>
          </View>
        }
        title={lessonWords.ending.title}
        footer={<EndingFooter day={day} onDone={leave} />}
      >
        <Ending day={day} />
      </Flow>
    );

  return (
    <Flow
      step={card.id}
      progress={(index + 1) / day.cards.length}
      onBack={index > 0 ? () => goTo(index - 1) : undefined}
      onClose={leave}
      above={
        <View style={styles.above}>
          {card.spot && !game && <Spot name={card.spot} size={asks(card) ? 80 : 112} />}
          {index === 0 && (
            <T as="label" tone="brand" style={styles.lesson}>
              {day.title}
            </T>
          )}
        </View>
      }
      title={card.title}
      footer={
        game && !game.over ? (
          <GameFooter game={game} onSkip={next} />
        ) : isLast ? (
          <LastCardFooter
            label={card.button}
            tool={tool}
            onFinish={() => {
              finish();
              if (rereading) leave();
            }}
            onTool={(route: ToolRoute) => {
              finish();
              // In place of the lesson, so coming back from the tool doesn't lead here again.
              router.replace(route);
            }}
          />
        ) : (
          <Button label={card.button} onPress={next} />
        )
      }
    >
      <LessonCard
        blocks={tool ? card.blocks.slice(0, -1) : card.blocks}
        answers={answers}
        onAnswer={answer}
        onTool={(route) => router.push(route)}
        game={game}
      />
    </Flow>
  );
}

const styles = StyleSheet.create({
  above: { gap: space.m },
  // The lesson's own name, close over the title of its first card.
  lesson: { marginBottom: -space.s },
  settle: { alignSelf: "flex-start", marginLeft: space.l },
});
