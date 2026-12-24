import { useLocalSearchParams } from "expo-router";
import { CourseDayScreen } from "@/screens/course";

export default function CourseIdRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CourseDayScreen id={id} />;
}
