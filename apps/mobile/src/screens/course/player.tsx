import type { CourseDay } from "@clearing/content/course";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Flow, HelpLink, T } from "@/components";
import { Spot } from "@/components/art";
import { Settle } from "@/components/motion";
import { useOpen } from "@/screens/tools/use-open";
import { space } from "@/theme";
import { drawingSize, footerTool, LessonCard } from "./card";
import { Ending, EndingFooter, useEndingTitle } from "./ending";
import { GameFooter, LastCardFooter } from "./footer";
import { useLesson } from "./use-lesson";
import { useShort } from "./use-short";
import { useSortGame } from "./use-sort-game";

/** Plays one lesson, a card at a time. Every question can be left: the main button moves on. */
export function LessonPlayer({ day }: { day: CourseDay }) {
  const router = useRouter();
  const open = useOpen();
  const { index, answers, answer, type, goTo, finish, finished, rereading } = useLesson(day);
  const card = day.cards[index]!;
  const game = useSortGame(card, answers, answer);
  const isLast = index === day.cards.length - 1;
  const { tool, rest } = footerTool(card, isLast);

  const short = useShort();
  const drawing = drawingSize(card, short);
  const endingTitle = useEndingTitle(day);

  const leave = () => (router.canGoBack() ? router.back() : router.replace("/learn"));
  const next = () => goTo(index + 1);

  if (finished)
    return (
      <Flow
        step="end"
        progress={1}
        onClose={leave}
        above={
          <View style={styles.settle}>
            <Settle>
              <Spot name={card.spot ?? "seedling"} size={short ? 88 : 132} />
            </Settle>
          </View>
        }
        title={endingTitle}
        footer={<EndingFooter day={day} onDone={leave} />}
      >
        <Ending day={day} />
      </Flow>
    );

  return (
    <Flow
      // The piles at the end of the sorting practice are read from the top, like a new card.
      step={game?.over ? `${card.id}-piles` : card.id}
      progress={(index + 1) / day.cards.length}
      onBack={index > 0 ? () => goTo(index - 1) : undefined}
      onClose={leave}
      above={
        <View style={styles.above}>
          {drawing > 0 && <Spot name={card.spot!} size={drawing} />}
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
          <GameFooter game={game} onNext={game.next} onSkip={next} />
        ) : isLast ? (
          <LastCardFooter
            label={card.button}
            tool={tool}
            onFinish={() => {
              finish();
              if (rereading) leave();
            }}
            onTool={(route) => {
              // Coming back from the tool leads to the end of the lesson, and what opens tomorrow.
              finish();
              open(route);
            }}
          />
        ) : (
          <>
            <Button label={card.button} onPress={next} />
            {tool && <HelpLink label={tool.label} />}
          </>
        )
      }
    >
      <LessonCard
        blocks={rest}
        answers={answers}
        onAnswer={answer}
        onType={type}
        onTool={open}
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
