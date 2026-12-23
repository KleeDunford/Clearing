import { COURSE_DAYS } from "@clearing/content/course";
import type { CourseDay } from "@clearing/content/course";
import { learnWords, lessonWords } from "@clearing/content/learn";
import { courseOrder, isEvening, journalDateFor, nextLesson } from "@clearing/core";
import { useRouter } from "expo-router";
import { Flow, T } from "@/components";
import { Plate } from "@/components/art";
import { useData, useNow } from "@/data";
import { usePicture } from "./picture";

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
  const evening = isEvening(data, now);
  const offer = lookBack && !offered && evening;
  const tonight = lookBack && !evening ? words.tonight : null;
  const done = { label: words.done, onPress: onDone };

  const title = next
    ? tomorrow.title
    : finished.title(courseOrder(data, days, day.audience).length);
  const lines = next
    ? [day.closing, tonight, tomorrow.detail(next.title)]
    : [day.closing, words.stay, tonight];
  const blocks = lines
    .filter((text) => text !== null)
    .map((text) => ({ type: "text", text }) as const);
  const picture = usePicture()(title, blocks, offer ? 2 : 1);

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
      {picture ? <Plate name={next ? "cup" : "seedling"} height={picture} /> : null}
      {blocks.map(({ text }) => (
        <T key={text}>{text}</T>
      ))}
    </Flow>
  );
}
