import { Screen, T } from "@/components";

export function MaybeRevisitScreen({ id }: { id: string }) {
  return (
    <Screen title="MaybeRevisit" back>
      <T>{id}</T>
    </Screen>
  );
}
