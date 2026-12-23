import { Screen, T } from "@/components";

export function ReflectScreen({ date }: { date: string }) {
  return (
    <Screen title="Reflect" back>
      <T>{date}</T>
    </Screen>
  );
}
