import { pauseWords, waitingWords as words } from "@clearing/content/pause";
import { resolveWaiting, waitingAt, waitLonger } from "@clearing/core";
import type { DateKey, PauseRecord } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, LinkRow, Photo, Sheet, T, useReveal, useSay, Written } from "@/components";
import { Enter } from "@/components/motion";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { space, useTheme } from "@/theme";
import { WaitDay } from "./wait-day";

interface ThingProps {
  pause: PauseRecord;
  /** The record as it was when the screen opened: what "Change my answer" goes back to. */
  before: PauseRecord;
  today: DateKey;
}

export const isAnswered = (pause: PauseRecord, before: PauseRecord) =>
  pause.waitResult !== null || pause.waitUntil !== before.waitUntil;

/**
 * One line on the page, which opens on the question. A thing can be decided before its day too, by
 * someone who has made up their mind.
 */
export function WaitingRow({
  due,
  open,
  onToggle,
  ...thing
}: ThingProps & { due: boolean; open: boolean; onToggle: () => void }) {
  const { color } = useTheme();
  const { pause, before, today } = thing;
  const answered = isAnswered(pause, before);
  const node = useReveal(open);
  const name = pause.item || words.noName;
  const day = before.waitUntil && (due ? words.chosen : words.comesUp)(before.waitUntil, today);
  return (
    <View ref={node} style={[styles.thing, { borderBottomColor: color.line }]}>
      {/* Answered, the answer stays in sight, so there is nothing left to open or fold. */}
      {answered ? (
        <LinkRow first title={name} />
      ) : (
        <LinkRow
          first
          title={name}
          detail={day ?? undefined}
          right={open ? "chevron-up" : "chevron-down"}
          expanded={open}
          onPress={onToggle}
        />
      )}
      {open || answered ? <Deciding {...thing} /> : null}
    </View>
  );
}

/** The question and its answers, or what they answered. */
function Deciding({ pause, before, today }: ThingProps) {
  const [picking, setPicking] = useState(false);
  const [day, setDay] = useState<DateKey | null>(null);
  /** Somebody else took it. It is saved like leaving it, and the line after it says so. */
  const [gone, setGone] = useState(false);
  const { id, waitResult, waitUntil, photoId, messageToSelf } = pause;
  const answered = isAnswered(pause, before);
  const said = waitResult
    ? words.done[gone && waitResult === "left" ? "gone" : waitResult]
    : words.done.longer(waitUntil ?? today, today);
  useSay(answered ? said : null);
  const decide = (result: "left" | "took", wasGone = false) => {
    setGone(wasGone);
    void commit(resolveWaiting(store.getData(), id, result, now()));
  };
  const waitUntilDay = (date: DateKey) => void commit(waitLonger(store.getData(), id, date, now()));

  if (answered)
    return (
      <Enter style={styles.answers}>
        <T>{said}</T>
        {before.waitUntil ? (
          <Button
            kind="quiet"
            label={words.undo}
            onPress={() => waitUntilDay(before.waitUntil!)}
            style={styles.undo}
          />
        ) : null}
      </Enter>
    );

  return (
    <View style={styles.answers}>
      {photoId ? <Photo id={photoId} item={pause.item} height={180} /> : null}
      {messageToSelf ? (
        <View>
          <T as="small" tone="inkSoft">
            {words.yourNote}
          </T>
          <Written>{`“${messageToSelf}”`}</Written>
        </View>
      ) : null}
      <T as="strong">{words.ask}</T>
      <Button kind="secondary" label={words.left} onPress={() => decide("left")} />
      <Button kind="secondary" label={words.took} onPress={() => decide("took")} />
      {waitingAt(pause.placeSkipped ? null : pause.place).mayBeGone ? (
        <Button kind="secondary" label={words.gone} onPress={() => decide("left", true)} />
      ) : null}
      <Button kind="quiet" label={words.longer} onPress={() => setPicking(true)} />
      <Sheet
        open={picking}
        onClose={() => setPicking(false)}
        title={words.longer}
        buttons={
          <Button
            label={pauseWords.choice.save}
            needs={!day && pauseWords.choice.missingDate}
            onPress={() => {
              if (day) waitUntilDay(day);
              setPicking(false);
            }}
          />
        }
      >
        <WaitDay days={["tomorrow", "week"]} today={today} value={day} onChange={setDay} />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  thing: { borderBottomWidth: 1 },
  answers: { gap: space.m, paddingBottom: space.l },
  undo: { alignSelf: "flex-start", paddingHorizontal: 0 },
});
