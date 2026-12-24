import { courseDays } from "@clearing/content/course";
import type { CourseDay } from "@clearing/content/course";
import { learnWords } from "@clearing/content/learn";
import {
  courseOrder,
  currentLesson,
  dayStatus,
  lessonReadOn,
  nextLesson,
  pageAgain,
  profileOf,
} from "@clearing/core";
import { livesTogether } from "@clearing/core/share";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { Columns, Line, Lines, More, Screen, Section, Sections, Tick } from "@/components";
import { useData, useToday } from "@/data";
import { LessonNow, NoLessonNow } from "./lesson-now";
import { lessonsDone, ownDrawing } from "./lessons";
import { PageAgain } from "./page-again";
import { useLessonShown } from "./use-lesson-shown";

/**
 * The lesson for today, then what is still to come. All of them are open. Once all are read there is
 * one page of them a week in its place.
 */
export function LearnScreen() {
  const router = useRouter();
  const data = useData();
  const today = useToday();
  const { audience } = profileOf(data);
  const together = livesTogether(data);
  const DAYS = Object.values(courseDays(together));
  const { list, read, roadmap, supporterMore } = learnWords;
  const readToday = lessonReadOn(data, DAYS, audience, today);
  // One that Today leaves alone for a while can still be the next one here.
  const now =
    currentLesson(data, DAYS, audience, today) ??
    (readToday ? null : nextLesson(data, DAYS, audience, today));
  const next = nextLesson(data, DAYS, audience, today)?.day;
  // The day they read the last one is for that.
  const again = !next && !readToday && audience === "me" ? pageAgain(data, DAYS, today) : null;
  useLessonShown(now?.day.id);

  const lessons = courseOrder(data, DAYS, audience, today);
  const isRead = (day: CourseDay) => Boolean(data.course[day.id]?.completedAt);
  const toCome = lessons.filter((day) => !isRead(day) && day !== now?.day);
  const behind = lessons.filter(isRead);
  const row = (day: CourseDay) => {
    const status = dayStatus(data, DAYS, audience, day.id, today);
    return {
      spot: ownDrawing(day),
      title: day.title,
      detail: status === "known" ? list.known : day.summary,
      end: status === "inProgress" ? list.started : undefined,
      onPress: () => router.navigate(`/course/${day.id}`),
    };
  };
  return (
    <Screen title={learnWords.title} wide>
      <Columns>
        {now ? (
          <LessonNow {...now} />
        ) : again ? (
          <PageAgain {...again} />
        ) : (
          <NoLessonNow
            next={next}
            // After the last of them, the one that was read last.
            read={readToday ?? behind.at(-1)}
            count={lessonsDone(data, DAYS, audience)}
          />
        )}
        <Sections>
          {toCome.length ? (
            <Section title={list.title} note={list.detail}>
              <Lines>
                {toCome.map((day) => (
                  <Line key={day.id} {...row(day)} />
                ))}
              </Lines>
            </Section>
          ) : null}
          {behind.length ? (
            <More label={read.label(behind.length)}>
              <Lines>
                {behind.map((day) => (
                  <Line
                    key={day.id}
                    {...row(day)}
                    detail={undefined}
                    heard={`${day.title}, ${read.done}`}
                    end={<Tick />}
                  />
                ))}
              </Lines>
            </More>
          ) : null}
          {audience === "me" ? (
            <Lines>
              <Line
                spot={roadmap.spot}
                title={roadmap.title}
                detail={roadmap.detail}
                onPress={() => router.navigate(roadmap.route as Href)}
              />
            </Lines>
          ) : (
            <Section title={supporterMore.title}>
              <Lines>
                {supporterMore.links(together).map(({ route, spot, title, detail }) => (
                  <Line
                    key={route}
                    spot={spot}
                    title={title}
                    detail={detail}
                    onPress={() => router.navigate(route as Href)}
                  />
                ))}
              </Lines>
            </Section>
          )}
        </Sections>
      </Columns>
    </Screen>
  );
}
