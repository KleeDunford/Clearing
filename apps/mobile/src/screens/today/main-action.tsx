import type { TodayAction } from "@clearing/core";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Card, T } from "@/components";
import { Spot } from "@/components/art";
import { Enter, Settle } from "@/components/motion";
import { space } from "@/theme";
import { LetGoAnswers } from "./let-go";
import type { AnswerLetGo } from "./let-go";
import { useRoom } from "./use-room";
import { drawingFor, wordsFor } from "./words";

/** The one thing Today is about. When there is nothing, a cup of tea and no button. */
export function MainAction({ action, onLetGo }: { action: TodayAction; onLetGo: AnswerLetGo }) {
  const router = useRouter();
  // On a small screen, or with big words, the drawing would push the button out of sight.
  const drawn = useRoom().height >= 640;
  const words = wordsFor(action);
  if (action.kind === "rest")
    return (
      <View style={styles.rest}>
        <Settle>
          <Spot name={drawingFor(action)} size={128} />
        </Settle>
        <View style={styles.restWords}>
          <T as="heading" center>
            {words.title}
          </T>
          <T tone="inkSoft" center>
            {words.detail}
          </T>
        </View>
      </View>
    );
  return (
    <Enter key={action.kind === "letGo" ? action.sortId : action.kind}>
      <Card style={styles.card}>
        {drawn && <Spot name={drawingFor(action)} size={action.kind === "letGo" ? 80 : 104} />}
        <View style={styles.words}>
          <T as="heading">{words.title}</T>
          <T tone="inkSoft">{words.detail}</T>
        </View>
        {action.kind === "letGo" ? (
          <LetGoAnswers sortId={action.sortId} onAnswer={onLetGo} />
        ) : (
          <Button label={words.button} onPress={() => router.push(action.route as Href)} />
        )}
      </Card>
    </Enter>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.l },
  words: { gap: space.xs },
  rest: { alignItems: "center", gap: space.l, paddingVertical: space.m },
  restWords: { gap: space.xs },
});
