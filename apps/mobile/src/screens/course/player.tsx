import type { CourseDay, ToolRoute } from "@clearing/content/course";
import { lessonWords } from "@clearing/content/learn";
import { isEvening, journalDateFor, lessonShows, roomInFocus } from "@clearing/core";
import { useRouter } from "expo-router";
import { Flow, HelpLink, T } from "@/components";
import { Plate } from "@/components/art";
import { useData, useNow } from "@/data";
import { useOpen } from "@/screens/tools/use-open";
import { useDrawing } from "@/theme";
import { footerTool, LessonCard } from "./card";
import { Ending } from "./ending";
import { useLesson } from "./use-lesson";
import { useSortGame } from "./use-sort-game";

/**
 * Plays one lesson, a card at a time. Every question can be left: the main button moves on. The
 * title is always right under the bar, with the drawing under it, of one size and in one place, so
 * nothing jumps between cards. The first card has the name of the lesson over its title, and the
 * others how long is left.
 */
export function LessonPlayer({ day }: { day: CourseDay }) {
  const router = useRouter();
  const data = useData();
  const now = useNow();
  const { cards, at, minutes, answers, told, answer, type, goTo, finish, finished, rereading } =
    useLesson(day);
  const card = cards[at]!;
  const game = useSortGame(card, answers, answer);
  const isLast = at === cards.length - 1;
  const { spot: tall } = useDrawing();
  const { tool, rest } = footerTool(
    card.blocks.filter(
      (block) =>
        lessonShows(data, block, now) &&
        (!block.ifPicked || answers[block.ifPicked.id] === block.ifPicked.value),
    ),
    isLast,
  );

  const openTool = useOpen();
  const open = (route: ToolRoute) =>
    openTool(route === "/room/mine" ? `/room/${roomInFocus(data)?.id}` : route);
  const leave = () => (router.canGoBack() ? router.back() : router.replace("/learn"));
  const next = () => goTo(at + 1);
  const last = useLastButtons(card.button, tool, {
    finish() {
      finish();
      if (rereading) leave();
    },
    open(route) {
      // Coming back from the tool leads to the end of the lesson, and to what comes next.
      finish();
      open(route);
    },
  });

  if (finished) return <Ending day={day} onDone={leave} />;

  const playing = game && !game.over ? game : null;
  const { next: another, last: piles, needs, skip } = lessonWords.game;
  const buttons = playing
    ? {
        next: {
          label: playing.at + 1 === playing.block.things.length ? piles : another,
          onPress: playing.next,
          needs: !playing.pile && needs,
        },
        skip: { label: skip, onPress: next },
      }
    : isLast
      ? last
      : {
          next: { label: card.button, onPress: next },
          footer: tool && <HelpLink label={tool.label} />,
        };

  return (
    <Flow
      // The piles at the end of the sorting practice are read from the top, like a new card.
      step={game?.over ? `${card.id}-piles` : card.id}
      progress={{ at: at + 1, of: cards.length }}
      onBack={at > 0 ? () => goTo(at - 1) : undefined}
      onClose={leave}
      over={at === 0 ? day.title : lessonWords.left(minutes)}
      title={card.title}
      {...buttons}
    >
      {card.spot ? <Plate name={card.spot} height={tall} /> : null}
      <LessonCard
        card={card}
        blocks={rest}
        answers={answers}
        told={told}
        onAnswer={answer}
        onType={type}
        onTool={open}
        game={game}
      />
      {at === 0 && !rereading ? (
        <T as="small" tone="inkSoft">
          {lessonWords.stop(minutes)}
        </T>
      ) : null}
    </Flow>
  );
}

interface Button {
  label: string;
  onPress: () => void;
}

/**
 * The last card: open the tool the lesson was about, or finish without it. Both finish the lesson.
 * A look-back belongs to the evening, so before then finishing is the main thing to do.
 */
function useLastButtons(
  label: string,
  tool: ReturnType<typeof footerTool>["tool"],
  then: { finish: () => void; open: (route: ToolRoute) => void },
): { next: Button; skip?: Button } {
  const data = useData();
  const now = useNow();
  const finish = { label, onPress: then.finish };
  if (!tool) return { next: finish };
  const open = { label: tool.label, onPress: () => then.open(tool.route) };
  const later =
    tool.route === "/reflect/today" &&
    (!isEvening(data, now) || Boolean(data.reflections[journalDateFor(now)]));
  return later ? { next: finish, skip: open } : { next: open, skip: finish };
}
