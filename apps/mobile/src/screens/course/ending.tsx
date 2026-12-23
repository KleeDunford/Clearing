import { COURSE_DAYS } from "@clearing/content/course";
import type { CourseDay } from "@clearing/content/course";
import { learnWords, lessonWords } from "@clearing/content/learn";
import { courseOrder, isEvening, journalDateFor, nextLesson } from "@clearing/core";
import { useRouter } from "expo-router";
import { Flow, T } from "@/components";
import { Plate } from "@/components/art";
import { Settle } from "@/components/motion";
import { useData, useNow } from "@/data";

const words = lessonWords.ending;
const LOOK_BACK = "/reflect/today";

/** The quiet end of a lesson: what it was, and what comes next. */
export function Ending({ day, onDone }: { day: CourseDay; onDone: () => void }) {
  const router = useRouter();
  const data = useData();
  const now = useNow();
  const days = Object.values(COURSE_DAYS);
  const next = nextLesson(data, days, day.audience)?.day;
  const { tomorrow, finished } = learnWords;

  const lookBack = day.audience === "me" && !data.reflections[journalDateFor(now)];
  // They have been offered it already if it was this lesson's own tool.
  const offered = day.cards.at(-1)!.blocks.some((b) => b.type === "tool" && b.route === LOOK_BACK);
  const offer = lookBack && !offered && isEvening(data, now);
  const tonight = lookBack && !offer ? <T>{words.tonight}</T> : null;
  const done = { label: words.done, onPress: onDone };

  return (
    <Flow
      step="end"
      progress={{ at: day.cards.length, of: day.cards.length }}
      onClose={onDone}
      over={day.title}
      title={next ? tomorrow.title : finished.title(courseOrder(data, days, day.audience).length)}
      next={offer ? { label: words.lookBack, onPress: () => router.replace(LOOK_BACK) } : done}
      skip={offer ? done : undefined}
    >
      <Settle>
        <Plate name={next ? "cup" : "seedling"} />
      </Settle>
      <T>{day.closing}</T>
      {next ? tonight : <T>{words.stay}</T>}
      {next ? <T>{tomorrow.detail(next.title)}</T> : tonight}
    </Flow>
  );
}
