import { kitWords } from "@clearing/content/kit";
import { useRouter } from "expo-router";
import { Button, Screen, T } from "@/components";

export default function NotFound() {
  const router = useRouter();
  return (
    <Screen title={kitWords.notFound.title}>
      <T>{kitWords.notFound.body}</T>
      <Button label={kitWords.notFound.button} onPress={() => router.dismissTo("/")} />
    </Screen>
  );
}
