import { COURSE_DAYS } from "@clearing/content/course";
import { kitWords } from "@clearing/content/kit";
import { lessonWords } from "@clearing/content/learn";
import { useRouter } from "expo-router";
import { Button, Empty, Screen } from "@/components";
import { LessonPlayer } from "./player";

/** Any lesson can be read at any time. Learn and Today suggest one a day. */
export function CourseDayScreen({ id }: { id: string }) {
  const day = Object.hasOwn(COURSE_DAYS, id) ? COURSE_DAYS[id] : undefined;
  return day ? <LessonPlayer key={day.id} day={day} /> : <NoSuchLesson />;
}

function NoSuchLesson() {
  const router = useRouter();
  return (
    <Screen
      back
      backTo="/learn"
      footer={<Button label={lessonWords.all} onPress={() => router.dismissTo("/learn")} />}
    >
      <Empty art="path" title={kitWords.notFound.title} body={kitWords.notFound.body} />
    </Screen>
  );
}
