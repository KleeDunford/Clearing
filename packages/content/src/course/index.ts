/** The course: one file per day for the person themselves, and supporter.ts for people who care. */
import { me1 } from "./me-1";
import { me2 } from "./me-2";
import { me3 } from "./me-3";
import { me4 } from "./me-4";
import { me5 } from "./me-5";
import { me6 } from "./me-6";
import { me7 } from "./me-7";
import { me8 } from "./me-8";
import { me9 } from "./me-9";
import { me10 } from "./me-10";
import { supporterDays } from "./supporter";
import type { CourseDay } from "./types";

export * from "./types";

/** Their four lessons, for the order they come in. What they say can differ: see `courseDays`. */
export const SUPPORTER_DAYS: CourseDay[] = supporterDays(false);

/** In the standard order. The app may bring a day forward; no day after the second relies on another. */
export const ME_DAYS: CourseDay[] = [me1, me2, me3, me4, me5, me6, me7, me8, me9, me10];

const byId = (days: CourseDay[]): Readonly<Record<string, CourseDay>> =>
  Object.fromEntries([...ME_DAYS, ...days].map((day) => [day.id, day]));
const TOGETHER = byId(supporterDays(true));

/** Every day of both courses, by id: COURSE_DAYS["me-4"]. */
export const COURSE_DAYS = byId(SUPPORTER_DAYS);
/** The same, in the words for someone who lives with the person they help (`livesTogether`). */
export const courseDays = (together: boolean) => (together ? TOGETHER : COURSE_DAYS);
