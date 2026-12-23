import { COURSE_DAYS } from "@clearing/content/course";
import type { CourseDay } from "@clearing/content/course";
import { kitWords } from "@clearing/content/kit";
import { lessonWords } from "@clearing/content/learn";
import { courseOrder } from "@clearing/core";
import type { LessonStatus } from "@clearing/core";
import { useRouter } from "expo-router";
import { Button, Empty, Screen } from "@/components";
import type { SpotName } from "@/components/art";
import { useData } from "@/data";

function Page({ art, title, body }: { art: SpotName; title: string; body: string }) {
  const router = useRouter();
  return (
    <Screen
      back
      backTo="/learn"
      footer={
        <Button label={lessonWords.notYet.button} onPress={() => router.dismissTo("/learn")} />
      }
    >
      <Empty art={art} title={title} body={body} />
    </Screen>
  );
}

/** Someone followed a link to a lesson before its day. */
export function NotYet({ day, status }: { day: CourseDay; status: LessonStatus }) {
  const data = useData();
  const { tomorrow, later } = lessonWords.notYet;
  if (status === "tomorrow")
    return <Page art="calendar" title={tomorrow.title(day.title)} body={tomorrow.body} />;
  const next = courseOrder(data, Object.values(COURSE_DAYS), day.audience).find(
    (d) => !data.course[d.id]?.completedAt,
  );
  return <Page art="path" title={later.title(day.title)} body={later.body(next!.title)} />;
}

export function NoSuchLesson() {
  return <Page art="path" title={kitWords.notFound.title} body={kitWords.notFound.body} />;
}
