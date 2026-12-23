import { COURSE_DAYS } from "@clearing/content/course";
import type { CourseDay } from "@clearing/content/course";
import { learnWords, lessonWords } from "@clearing/content/learn";
import { courseOrder, isEvening, journalDateFor } from "@clearing/core";
import { useRouter } from "expo-router";
import { Button, T } from "@/components";
import { useData, useNow } from "@/data";

const words = lessonWords.ending;
const LOOK_BACK = "/reflect/today";

/** What can follow the lesson they've finished: tonight's look-back, and tomorrow's lesson. */
function useNext(day: CourseDay) {
  const data = useData();
  const now = useNow();
  const lessons = courseOrder(data, Object.values(COURSE_DAYS), day.audience);
  const lookBack = day.audience === "me" && !data.reflections[journalDateFor(now)];
  // They have been offered it already if it was this lesson's own tool.
  const offered = day.cards.at(-1)!.blocks.some((b) => b.type === "tool" && b.route === LOOK_BACK);
  const offer = lookBack && !offered && isEvening(data, now);
  return {
    lesson: lessons.find((d) => !data.course[d.id]?.completedAt),
    count: lessons.length,
    /** A button now, or a line saying where it will be. */
    lookBack: offer ? "button" : lookBack ? "line" : null,
  };
}

export function useEndingTitle(day: CourseDay): string {
  const { lesson, count } = useNext(day);
  return lesson ? learnWords.tomorrow.title : learnWords.finished.title(count);
}

/** The quiet end of a lesson: what it was, and what comes next. */
export function Ending({ day }: { day: CourseDay }) {
  const next = useNext(day);
  const tonight = next.lookBack === "line" ? <T>{words.tonight}</T> : null;
  return (
    <>
      <T>{day.closing}</T>
      {next.lesson ? tonight : <T>{words.stay}</T>}
      {next.lesson ? <T>{learnWords.tomorrow.detail(next.lesson.title)}</T> : tonight}
    </>
  );
}

export function EndingFooter({ day, onDone }: { day: CourseDay; onDone: () => void }) {
  const router = useRouter();
  if (useNext(day).lookBack !== "button") return <Button label={words.done} onPress={onDone} />;
  return (
    <>
      <Button label={words.lookBack} onPress={() => router.replace(LOOK_BACK)} />
      <Button kind="secondary" label={words.done} onPress={onDone} />
    </>
  );
}
