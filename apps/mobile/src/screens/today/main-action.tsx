import { today as words } from "@clearing/content/today";
import type { TodayAction } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Button, Card, T } from "@/components";
import { Spot } from "@/components/art";
import { Enter, Settle } from "@/components/motion";
import { useData } from "@/data";
import { space, useRoom } from "@/theme";
import { Answers, isAsked } from "./answers";
import type { OnAnswer } from "./answers";
import { drawingFor, wordsFor } from "./words";

/** Under this height, with the size of the words taken off, the button would be out of sight. */
export const TIGHT = 480;

/** The one thing Today is about, on the one white card. With nothing to do, a cup of tea instead. */
export function MainAction({
  action,
  onOpen,
  onAnswer,
}: {
  action: TodayAction;
  onOpen: (route: string) => void;
  onAnswer: OnAnswer;
}) {
  const data = useData();
  const { width, height } = useRoom();
  const { title, detail, button } = wordsFor(action, data);
  if (action.kind === "rest")
    return (
      <View style={styles.rest}>
        <Settle>
          <Spot name={drawingFor(action)} size={112} />
        </Settle>
        <View style={styles.words}>
          <T as="heading" center>
            {title}
          </T>
          <T tone="inkSoft" center>
            {detail}
          </T>
        </View>
      </View>
    );
  const asked = isAsked(action);
  // On a small screen, or with big words, the drawing would push the button out of sight.
  const drawn = height >= 640 && width >= 320;
  const tight = height < TIGHT;
  return (
    <Enter key={action.kind === "letGo" ? action.sortId : action.kind}>
      <Card style={[styles.card, tight && styles.tight]}>
        <View style={styles.top}>
          <View style={[styles.words, styles.beside]}>
            {action.kind === "safety" ? (
              <T as="label" tone="brand">
                {words.safety.first}
              </T>
            ) : null}
            <T as="heading">{title}</T>
          </View>
          {drawn && <Spot name={drawingFor(action)} size={84} />}
        </View>
        {/* A safety step is never cut short. With no room for all of it, it's read on its own page. */}
        {tight && action.kind === "safety" ? null : <T tone="inkSoft">{detail}</T>}
        {asked ? (
          <Answers
            main={tight ? "tight" : true}
            action={action}
            onAnswer={onAnswer}
            onOpen={onOpen}
          />
        ) : (
          <Button label={button} onPress={() => onOpen(action.route)} />
        )}
      </Card>
    </Enter>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.l },
  tight: { gap: space.m },
  top: { flexDirection: "row", alignItems: "center", gap: space.m },
  beside: { flex: 1 },
  words: { gap: space.xs },
  rest: { alignItems: "center", gap: space.m, paddingVertical: space.s },
});
