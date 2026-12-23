import { COURSE_DAYS } from "@clearing/content/course";
import { dayStatus } from "@clearing/core";
import { useData, useToday } from "@/data";
import { NoSuchLesson, NotYet } from "./not-yet";
import { LessonPlayer } from "./player";

export function CourseDayScreen({ id }: { id: string }) {
  const data = useData();
  const today = useToday();
  const day = Object.hasOwn(COURSE_DAYS, id) ? COURSE_DAYS[id] : undefined;
  if (!day) return <NoSuchLesson />;
  const status = dayStatus(data, Object.values(COURSE_DAYS), day.audience, day.id, today);
  if (status === "tomorrow" || status === "later") return <NotYet day={day} status={status} />;
  return <LessonPlayer key={day.id} day={day} />;
}
