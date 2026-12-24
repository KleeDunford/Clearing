import { useLocalSearchParams } from "expo-router";
import { ReflectScreen } from "@/screens/reflect";

export default function ReflectDateRoute() {
  const { date } = useLocalSearchParams<{ date: string }>();
  return <ReflectScreen date={date} />;
}
