import { waitingWords as words } from "@clearing/content/pause";
import { resolveWaiting, waitLonger } from "@clearing/core";
import type { DateKey, PauseRecord } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Card, Icon, Photo, Sheet, T, Tap, useReveal } from "@/components";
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

const nameOf = (pause: PauseRecord) => pause.item || words.noName;

/** Its day has come. One tap decides, and every answer can be changed. */
export function WaitingThing({ pause, before, today }: ThingProps) {
  return (
    <Card>
      <View style={styles.name}>
        <T as="heading">{nameOf(pause)}</T>
        {before.waitUntil && !isAnswered(pause, before) ? (
          <T as="small" tone="inkSoft">
            {words.chosen(before.waitUntil, today)}
          </T>
        ) : null}
      </View>
      <Deciding pause={pause} before={before} today={today} />
    </Card>
  );
}

/** Its day hasn't come yet. A line on the paper, which opens for someone who has made up their mind. */
export function LaterThing({
  open,
  onToggle,
  ...thing
}: ThingProps & { open: boolean; onToggle: () => void }) {
  const { color } = useTheme();
  const { pause, before, today } = thing;
  const answered = isAnswered(pause, before);
  const node = useReveal(open);
  // Answered, the answer stays in sight, so there is nothing left to open or fold.
  if (answered)
    return (
      <View style={styles.later}>
        <T as="strong" style={styles.answered}>
          {nameOf(pause)}
        </T>
        <Deciding {...thing} />
      </View>
    );
  return (
    <View ref={node} style={styles.later}>
      <Tap
        onPress={onToggle}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        style={styles.row}
      >
        <View style={styles.words}>
          <T as="strong">{nameOf(pause)}</T>
          {before.waitUntil ? (
            <T as="small" tone="inkSoft">
              {words.comesUp(before.waitUntil, today)}
            </T>
          ) : null}
        </View>
        <Icon name={open ? "chevron-up" : "chevron-down"} color={color.inkQuiet} />
      </Tap>
      {open ? <Deciding {...thing} /> : null}
    </View>
  );
}

const isAnswered = (pause: PauseRecord, before: PauseRecord) =>
  pause.waitResult !== null || pause.waitUntil !== before.waitUntil;

/** The question and its three answers, or what they answered. */
function Deciding({ pause, before, today }: ThingProps) {
  const [picking, setPicking] = useState(false);
  const { id, waitResult, waitUntil, photoId, messageToSelf } = pause;
  const decide = (result: "left" | "took") =>
    void commit(resolveWaiting(store.getData(), id, result, now()));
  const waitUntilDay = (date: DateKey) => void commit(waitLonger(store.getData(), id, date, now()));

  if (isAnswered(pause, before))
    return (
      <Enter style={styles.answers}>
        <T accessibilityLiveRegion="polite">
          {waitResult ? words.done[waitResult] : words.done.longer(waitUntil ?? today, today)}
        </T>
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
          <T>{`“${messageToSelf}”`}</T>
        </View>
      ) : null}
      <T as="strong">{words.ask}</T>
      <Button kind="secondary" label={words.left} onPress={() => decide("left")} />
      <Button kind="secondary" label={words.took} onPress={() => decide("took")} />
      <Button
        kind="quiet"
        label={words.longer}
        onPress={() => setPicking(true)}
        style={styles.longer}
      />
      <Sheet open={picking} onClose={() => setPicking(false)} title={words.longer}>
        <WaitDay
          today={today}
          value={null}
          onChange={(date) => {
            if (!date) return;
            waitUntilDay(date);
            setPicking(false);
          }}
        />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  name: { gap: space.xs },
  later: { gap: space.xs },
  answered: { paddingTop: space.m },
  row: { flexDirection: "row", alignItems: "center", gap: space.m, paddingVertical: space.m },
  words: { flex: 1, gap: 2 },
  answers: { gap: space.m },
  longer: { paddingHorizontal: space.s },
  undo: { alignSelf: "flex-start", paddingHorizontal: 0 },
});
