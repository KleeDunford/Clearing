import { safetyWords } from "@clearing/content/safety";
import { useRouter } from "expo-router";
import { Button, Heading, Screen, T } from "@/components";
import { Spot } from "@/components/art";
import { useDrawing } from "@/theme";

/** Before the first answer: what this is, and that any of it can be skipped. */
export function SafetyIntro() {
  const router = useRouter();
  const words = safetyWords.intro;
  const { spot } = useDrawing();
  return (
    <Screen
      back
      footer={<Button label={words.button} onPress={() => router.push("/safety?ask=all")} />}
    >
      <Spot name="nightLight" size={spot} trim />
      <Heading title={words.title} lede={words.body} />
      <T>{words.skip}</T>
      <T as="small" tone="inkSoft">
        {words.privacy}
      </T>
    </Screen>
  );
}
