import { safetyWords } from "@clearing/content/safety";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { Button, HelpLink, Screen, T } from "@/components";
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
      <Spot name="door" size={140} />
      <T as="title">{words.title}</T>
      <T>{words.body}</T>
      <T>{words.skip}</T>
      <T as="small" tone="inkSoft">
        {words.privacy}
      </T>
      <View style={{ alignItems: "flex-start" }}>
        <HelpLink />
      </View>
    </Screen>
  );
}
