import type { TodayAction } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Button, Card, T } from "@/components";
import { Spot } from "@/components/art";
import { Enter, Settle } from "@/components/motion";
import { useData } from "@/data";
import { space, useDrawing, useWide } from "@/theme";
import { Answers, awayFor, isAsked } from "./answers";
import type { OnAnswer } from "./answers";
import { ActionArt } from "./art";
import type { useFits } from "./fit";
import { PutAway } from "./put-away";
import { wordsFor } from "./words";

/** Under this height, with the size of the words taken off, the page is closer together. */
export const TIGHT = 480;

/** The one thing Today is about, on the one white card. With nothing to do, a cup of tea instead. */
export function MainAction({
  action,
  fits,
  onOpen,
  onAnswer,
}: {
  action: TodayAction;
  fits: ReturnType<typeof useFits>;
  onOpen: (route: string) => void;
  onAnswer: OnAnswer;
}) {
  const data = useData();
  const drawing = useDrawing();
  const { wide } = useWide();
  const { label, title, detail, button } = wordsFor(action, data);
  if (action.kind === "rest")
    return (
      <View style={styles.rest}>
        <Settle>
          <Spot name="cup" size={drawing.spot} />
        </Settle>
        <View style={styles.words}>
          <T as="heading" center>
            {title}
          </T>
          {detail ? (
            <T tone="inkSoft" center>
              {detail}
            </T>
          ) : null}
        </View>
      </View>
    );
  const away = awayFor(action, data);
  const asked = isAsked(action);
  // A safety step can be long, so it has the whole width.
  const below = action.kind === "safety";
  const whole = fits({ label, title, detail, quiet: asked, below });
  const about = whole && detail ? <T tone="inkSoft">{detail}</T> : null;
  return (
    <Enter key={"id" in action ? action.id : action.kind}>
      <Card style={styles.card}>
        <View style={styles.words}>
          {label ? (
            <T as="label" tone="brand" style={away && styles.clear}>
              {label}
            </T>
          ) : null}
          <View style={styles.top}>
            <View style={styles.text}>
              {/* A long name of theirs ends in dots here. It is whole where it is kept. */}
              <T as="heading" numberOfLines={wide ? undefined : 4}>
                {title}
              </T>
              {below ? null : about}
            </View>
            <View style={away && !label && styles.under}>
              <ActionArt action={action} size={drawing.card} />
            </View>
          </View>
          {below ? about : null}
        </View>
        {asked ? (
          <Answers lead whole={whole} action={action} onAnswer={onAnswer} onOpen={onOpen} />
        ) : (
          <Button label={button} onPress={() => action.route && onOpen(action.route)} />
        )}
        {/* In the corner to the eye. Read last, after what it would put away. */}
        {away ? (
          <PutAway label={away.label} onPress={() => onAnswer(away)} style={styles.corner} />
        ) : null}
      </Card>
    </Enter>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.l },
  words: { gap: space.xs },
  top: { flexDirection: "row", alignItems: "flex-start", gap: space.m },
  text: { flex: 1, gap: space.xs },
  // The label ends before the X, and without one the drawing begins under it.
  clear: { paddingRight: 28 },
  under: { marginTop: 26 },
  corner: { position: "absolute", top: 4, right: 4 },
  rest: { alignItems: "center", gap: space.m, paddingVertical: space.s },
});
