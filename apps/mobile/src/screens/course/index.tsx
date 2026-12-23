import { Screen, T } from "@/components";

export function CourseDayScreen({ id }: { id: string }) {
  return (
    <Screen title="CourseDay" back>
      <T>{id}</T>
    </Screen>
  );
}
