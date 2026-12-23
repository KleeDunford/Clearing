import { COURSE_DAYS } from "@clearing/content/course";
import { learnWords } from "@clearing/content/learn";
import { currentLesson, dayStatus, nextLesson, profileOf } from "@clearing/core";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { Columns, HelpCorner, Line, Lines, Screen, Section, Sections } from "@/components";
import { useData, useToday } from "@/data";
import { LessonNow, NoLessonNow } from "./lesson-now";

const DAYS = Object.values(COURSE_DAYS);

/** The lesson for today and why it is that one, then every lesson, all of them open. */
export function LearnScreen() {
  const router = useRouter();
  const data = useData();
  const today = useToday();
  const { audience } = profileOf(data);
  const lessons = DAYS.filter((day) => day.audience === audience);
  const now = currentLesson(data, DAYS, audience, today);
  const { list, more } = learnWords;
  /** Where a lesson stands, in a word. One that hasn't been read has the arrow and nothing else. */
  const status = (id: string) =>
    list.status[dayStatus(data, DAYS, audience, id, today)] || undefined;
  const next = nextLesson(data, DAYS, audience)?.day;
  return (
    <Screen title={learnWords.title} end={<HelpCorner />} wide>
      <Columns>
        {now ? <LessonNow {...now} /> : <NoLessonNow day={next} count={lessons.length} />}
        <Sections>
          <Section title={list.title(lessons.length)} note={next && list.detail}>
            <Lines>
              {lessons.map((day) => (
                <Line
                  key={day.id}
                  spot={day.cards[0]?.spot}
                  title={day.title}
                  detail={day.summary}
                  end={status(day.id)}
                  onPress={() => router.navigate(`/course/${day.id}`)}
                />
              ))}
            </Lines>
          </Section>
          <Section title={more.title}>
            <Lines>
              {more[audience].map(({ route, title, detail }) => (
                <Line
                  key={route}
                  title={title}
                  detail={detail}
                  onPress={() => router.navigate(route as Href)}
                />
              ))}
            </Lines>
          </Section>
        </Sections>
      </Columns>
    </Screen>
  );
}
