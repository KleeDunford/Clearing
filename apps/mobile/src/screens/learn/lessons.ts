import type { CourseDay } from "@clearing/content/course";
import type { Audience, Data } from "@clearing/core";
import type { SpotName } from "@/components/art";

/** The drawing on a lesson's first card, which stands for it on Today, on Learn and at its end. */
export const ownDrawing = (day: CourseDay): SpotName => day.cards[0]?.spot ?? "notebook";

/** How many lessons there are when all of them are read. Null when one of them never was. */
export function lessonsDone(data: Data, days: readonly CourseDay[], audience: Audience) {
  const mine = days.filter((day) => day.audience === audience);
  return mine.every((day) => data.course[day.id]?.completedAt) ? mine.length : null;
}
