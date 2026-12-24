import type { SoFar, TodayAction } from "@clearing/core";
import { waitingWords } from "@clearing/content/pause";
import { today as words } from "@clearing/content/today";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Card, Icon, More, T, Written } from "@/components";
import { Spot } from "@/components/art";
import { Enter, Settle } from "@/components/motion";
import { useData } from "@/data";
import { YourNote } from "@/screens/pause/your-note";
import { space, useDrawing, useRoom, useTheme, useWide } from "@/theme";
import { Answers, awayFor, isAsked } from "./answers";
import type { OnAnswer } from "./answers";
import { ActionArt } from "./art";
import { NARROW } from "./fit";
import type { useFits } from "./fit";
import { PutAway } from "./put-away";
import { stepFor, wordsFor } from "./words";

/** Under this height, with the size of the words taken off, the page is closer together. */
export const TIGHT = 480;

/** The one thing Today is about, on the one white card. With nothing asked, a cup of tea instead. */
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
  const { width } = useRoom();
  const [unfolded, setUnfolded] = useState(false);
  const { label, title, detail, stays, button } = wordsFor(action, data);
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
  const soFar = action.kind === "lookBack" ? action.soFar : undefined;
  const visit = action.kind === "visit";
  // What they said about a thing whose day it is: their note comes first, and all of it stays.
  const waiting = action.kind === "waiting";
  const note = waiting ? action.note : undefined;
  // A safety step can be long, and so can what they wrote, so those have the whole width.
  const below = action.kind === "safety" || visit || (waiting && !wide);
  const { whole, answers } = fits({ label, note, title, detail, quiet: asked || visit, below });
  // With no room for it over the answers, all but the beginning of the note folds.
  const folds = waiting && !whole && !answers;
  const line = whole || waiting || visit ? detail : stays;
  const about = !line ? null : visit ? (
    // What they wrote about the day is there on any phone. All of it is on the letter's page.
    <Written numberOfLines={whole ? 8 : 4}>{line}</Written>
  ) : (
    <T tone="inkSoft">{line}</T>
  );
  return (
    <Enter key={"id" in action ? action.id : action.kind}>
      <Card style={styles.card}>
        {note ? <YourNote text={note} lines={folds && !unfolded ? 2 : undefined} /> : null}
        <View style={styles.words}>
          {label ? (
            <T as="label" tone="brand" style={away && styles.clear}>
              {label}
            </T>
          ) : null}
          <View style={[styles.top, waiting && below && styles.middle]}>
            <View style={styles.text}>
              {/* A long name of theirs ends in dots here. It is whole where it is kept. */}
              <T as="heading" numberOfLines={wide ? undefined : 4}>
                {title}
              </T>
              {below ? null : about}
            </View>
            {/* On the smallest phone the answers need the room more than the drawing does. */}
            {folds && width < NARROW ? null : (
              <View style={away && !label && styles.under}>
                <ActionArt action={action} size={drawing.card} />
              </View>
            )}
          </View>
          {below && !folds ? about : null}
        </View>
        {folds && (note || about) ? (
          <View style={styles.fold}>
            <More label={waitingWords.youSaid} onOpen={setUnfolded}>
              {about}
            </More>
          </View>
        ) : null}
        {soFar ? <DoneToday soFar={soFar} /> : null}
        {asked ? (
          <Answers lead whole={whole} action={action} onAnswer={onAnswer} onOpen={onOpen} />
        ) : (
          <Button label={button} onPress={() => action.route && onOpen(action.route)} />
        )}
        {visit ? (
          <Button
            kind="quiet"
            label={words.safety.letter}
            onPress={() => onOpen("/safety/letter")}
            style={styles.quiet}
          />
        ) : null}
        {/* In the corner to the eye. Read last, after what it would put away. */}
        {away ? (
          <PutAway label={away.label} onPress={() => onAnswer(away)} style={styles.corner} />
        ) : null}
      </Card>
    </Enter>
  );
}

/** What they did for their home today, each with a tick, and what comes next. */
function DoneToday({ soFar: { did, next } }: { soFar: SoFar }) {
  const data = useData();
  const { color } = useTheme();
  const step = next && stepFor(data, { kind: "safety", ...next });
  const then = next && (step?.what ?? wordsFor({ kind: "safety", ...next }, data).title);
  return (
    <>
      <View role="list" style={styles.did}>
        {did.map((one, i) => (
          <View key={i} role="listitem" style={styles.tick}>
            <Icon name="check" size={22} color={color.brand} />
            <T style={styles.text}>{words.soFar.did(one)}</T>
          </View>
        ))}
      </View>
      {then ? (
        <View>
          <T as="label" tone="brand">
            {words.soFar.next}
          </T>
          <T>{then}</T>
        </View>
      ) : null}
    </>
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
  // One short line beside the drawing, with more under both.
  middle: { alignItems: "center" },
  // Its button brings air of its own.
  fold: { marginVertical: -space.s },
  did: { gap: space.s },
  tick: { flexDirection: "row", alignItems: "flex-start", gap: space.s },
  // It brings air of its own.
  quiet: { marginVertical: -space.s },
  corner: { position: "absolute", top: 4, right: 4 },
  rest: { alignItems: "center", gap: space.m, paddingVertical: space.s },
});
