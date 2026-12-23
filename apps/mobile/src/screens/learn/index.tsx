import { COURSE_DAYS } from "@clearing/content/course";
import type { CourseDay } from "@clearing/content/course";
import { learnWords } from "@clearing/content/learn";
import { courseOrder, dayStatus, profileOf } from "@clearing/core";
import type { LessonStatus } from "@clearing/core";
import { HelpCorner, Screen } from "@/components";
import { useData, useToday } from "@/data";
import { LessonNow, NoLessonNow } from "./lesson-now";
import { MoreToRead } from "./more-to-read";
import { Path } from "./path";

const DAYS = Object.values(COURSE_DAYS);
export interface PathLesson {
  day: CourseDay;
  status: LessonStatus;
}

/** The course as this person's own path: the lesson for now, then what is done and what's ahead. */
export function LearnScreen() {
  const data = useData();
  const today = useToday();
  const { audience } = profileOf(data);
  const lessons: PathLesson[] = courseOrder(data, DAYS, audience).map((day) => ({
    day,
    status: dayStatus(data, DAYS, audience, day.id, today),
  }));
  const now = lessons.find(({ status }) => status === "open" || status === "inProgress");
  return (
    <Screen title={learnWords.title} end={<HelpCorner />}>
      {now ? <LessonNow {...now} /> : <NoLessonNow lessons={lessons} />}
      <Path lessons={lessons} />
      <MoreToRead audience={audience} />
    </Screen>
  );
}
