import { courseDays } from "@clearing/content/course";
import type { CourseDay } from "@clearing/content/course";
import { learnWords, lessonWords } from "@clearing/content/learn";
import { isEvening, journalDateFor, nextLesson } from "@clearing/core";
import { livesTogether } from "@clearing/core/share";
import { useRouter } from "expo-router";
import { Flow, T } from "@/components";
import { Plate } from "@/components/art";
import { useData, useNow } from "@/data";
import { lessonsDone, ownDrawing } from "@/screens/learn/lessons";
import { useDrawing } from "@/theme";

const words = lessonWords.ending;
const LOOK_BACK = "/reflect/today";

/** The quiet end of a lesson: what it was, and what comes next. */
export function Ending({ day, onDone }: { day: CourseDay; onDone: () => void }) {
  const router = useRouter();
  const data = useData();
  const now = useNow();
  const days = Object.values(courseDays(livesTogether(data)));
  const today = journalDateFor(now);
  const next = nextLesson(data, days, day.audience, today)?.day;
  const { tomorrow, finished } = learnWords;

  // They have been offered it already if it was this lesson's own tool.
  const offered = day.cards.at(-1)!.blocks.some((b) => b.type === "tool" && b.route === LOOK_BACK);
  const offer =
    day.audience === "me" && !data.reflections[today] && !offered && isEvening(data, now);
  const done = { label: words.done, onPress: onDone };

  const title = next ? tomorrow.title : finished.title(lessonsDone(data, days, day.audience));

  return (
    <Flow
      step="end"
      progress={{ at: day.cards.length, of: day.cards.length }}
      onClose={onDone}
      over={day.title}
      title={title}
      next={offer ? { label: words.lookBack, onPress: () => router.replace(LOOK_BACK) } : done}
      skip={offer ? done : undefined}
    >
      <Plate name={ownDrawing(day)} height={useDrawing().spot} />
      <T>{day.closing}</T>
      <T>{next ? tomorrow.detail(next.title) : words.stay}</T>
    </Flow>
  );
}
