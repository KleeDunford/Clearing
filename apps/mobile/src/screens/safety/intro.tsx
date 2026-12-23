import { safetyWords } from "@clearing/content/safety";
import { useRouter } from "expo-router";
import { Button, Heading, HelpLink, Screen, T } from "@/components";
import { Spot } from "@/components/art";

/** Before the first answer: what this is, and that any of it can be skipped. */
export function SafetyIntro() {
  const router = useRouter();
  const words = safetyWords.intro;
  return (
    <Screen
      back
      footer={<Button label={words.button} onPress={() => router.push("/safety?ask=all")} />}
    >
      <Spot name="hall" size={140} trim />
      <Heading title={words.title} lede={words.body} />
      <T>{words.skip}</T>
      <T as="small" tone="inkSoft">
        {words.privacy}
      </T>
      <HelpLink />
    </Screen>
  );
}
