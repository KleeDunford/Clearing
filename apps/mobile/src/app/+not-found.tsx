import { useRouter } from "expo-router";
import { Button, Screen, T } from "@/components";

export default function NotFound() {
  const router = useRouter();
  return (
    <Screen title="That page isn't here">
      <T>The link may be old. Nothing you saved is affected.</T>
      <Button label="Go to Today" onPress={() => router.replace("/")} />
    </Screen>
  );
}
