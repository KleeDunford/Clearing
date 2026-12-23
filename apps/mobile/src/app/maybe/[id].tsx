import { useLocalSearchParams } from "expo-router";
import { MaybeRevisitScreen } from "@/screens/maybe/revisit";

export default function MaybeIdRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <MaybeRevisitScreen id={id} />;
}
