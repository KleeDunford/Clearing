import {
  noNameAt,
  pauseWords,
  placeLabels,
  toOptions,
  waitingWords as words,
  withPrice,
} from "@clearing/content/pause";
import {
  addDays,
  mayBeGone,
  nameWaiting,
  needsRoom,
  resolveWaiting,
  saidThen,
  waitLonger,
} from "@clearing/core";
import type { DateKey, PauseRecord, Place, WaitTime } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  Button,
  Chips,
  Field,
  Group,
  Groups,
  LinkRow,
  Photo,
  Sheet,
  T,
  useReveal,
  useSay,
} from "@/components";
import { Enter } from "@/components/motion";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { space, useDrawing, useTheme } from "@/theme";
import { Lines } from "./lines";
import { MakeRoom } from "./make-room";
import { useSaved } from "./use-saved";
import { WaitDay } from "./wait-day";
import { YourNote } from "./your-note";

interface ThingProps {
  pause: PauseRecord;
  /** The record as it was when the screen opened: what "Undo" goes back to. */
  before: PauseRecord;
  today: DateKey;
}

export const isAnswered = (pause: PauseRecord, before: PauseRecord) =>
  pause.waitResult !== null ||
  pause.waitUntil !== before.waitUntil ||
  pause.waitFrom !== before.waitFrom;

const placeOf = (pause: PauseRecord) => (pause.placeSkipped ? null : pause.place);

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
  const { item, journalDate, price, waitFrom, waitUntil } = pause;
  const answered = isAnswered(pause, before);
  const node = useReveal(open);
  const place = placeOf(pause);
  const name = withPrice(item || noNameAt(place), price);
  const seen = words.seen(journalDate, item ? place : null, today);
  return (
    <View ref={node} style={[styles.thing, { borderBottomColor: color.line }]}>
      {/* Answered, the answer stays in sight, so there is nothing left to open or fold. */}
      {answered ? (
        <LinkRow first title={name} />
      ) : (
        <LinkRow
          first
          title={name}
          detail={due || !waitUntil ? seen : `${seen} ${words.comesUp(waitUntil, waitFrom, today)}`}
          right={open ? "chevron-up" : "chevron-down"}
          expanded={open}
          onPress={onToggle}
        />
      )}
      {open || answered ? <Deciding due={due} {...thing} /> : null}
    </View>
  );
}

/** The question and its answers, or what they answered. */
function Deciding({ pause, before, today, due }: ThingProps & { due: boolean }) {
  const { page } = useDrawing();
  const [picking, setPicking] = useState(false);
  const [time, setTime] = useState<WaitTime | null>(null);
  /** Saved like leaving it, or like another day, and the line after it says what they said. */
  const [how, setHow] = useState<"gone" | "notToday" | null>(null);
  // One they put on the list in a hurry. The questions stay while they are being answered.
  const [bare] = useState(!pause.item || !!pause.placeSkipped);
  const { id, waitResult, waitUntil, waitFrom, photoId } = pause;
  const place = placeOf(pause);
  const answered = isAnswered(pause, before);
  const answers = place === "online" ? words.online : words;
  const said = how
    ? words.done[how]
    : waitResult
      ? words.done[waitResult]
      : words.done.longer(waitUntil ?? today, waitFrom, today);
  useSay(answered ? said : null);
  const decide = (result: "left" | "took" | "gone") => {
    const gone = result === "gone";
    setHow(gone ? "gone" : null);
    void commit(resolveWaiting(store.getData(), id, gone ? "left" : result, now()));
  };
  const askOn = (day: WaitTime, notToday = false) => {
    setHow(notToday ? "notToday" : null);
    void commit(waitLonger(store.getData(), id, day, now()));
  };

  if (answered)
    return (
      <Enter style={styles.answers}>
        <T>{said}</T>
        {needsRoom(pause) ? <MakeRoom pauseId={id} /> : null}
        {before.waitUntil ? (
          <Button
            kind="quiet"
            label={words.undo}
            onPress={() =>
              askOn({ waitUntil: before.waitUntil!, waitFrom: before.waitFrom ?? null })
            }
            style={styles.undo}
          />
        ) : null}
      </Enter>
    );

  return (
    <View style={styles.answers}>
      {photoId ? <Photo id={photoId} item={pause.item} height={page} /> : null}
      <Said pause={pause} />
      {bare ? <Name pause={pause} /> : null}
      <T as="strong">{words.ask}</T>
      <Button kind="secondary" label={answers.left} onPress={() => decide("left")} />
      <Button kind="secondary" label={answers.took} onPress={() => decide("took")} />
      {mayBeGone(place) ? (
        <Button kind="secondary" label={words.gone} onPress={() => decide("gone")} />
      ) : null}
      <View>
        {due ? (
          <Button
            kind="quiet"
            label={words.notToday}
            onPress={() => askOn({ waitUntil: addDays(today, 1), waitFrom: null }, true)}
          />
        ) : null}
        <Button kind="quiet" label={words.longer} onPress={() => setPicking(true)} />
      </View>
      <Sheet
        open={picking}
        onClose={() => setPicking(false)}
        title={words.longer}
        buttons={
          <Button
            label={pauseWords.choice.save}
            needs={!time && pauseWords.choice.missingDate}
            onPress={() => {
              if (time) askOn(time);
              setPicking(false);
            }}
          />
        }
      >
        <WaitDay place={place} value={time} onChange={setTime} />
      </Sheet>
    </View>
  );
}

/** What they said themselves on the day: their note, and their answers. */
function Said({ pause }: { pause: PauseRecord }) {
  const { reasons, words: note } = saidThen(pause);
  const lines = reasons.map((r) => pauseWords.verdict.reasons[r]);
  const [cantPay, noSpot] = [reasons.includes("cantPay"), reasons.includes("noSpot")];
  const nothingElse = reasons.length === Number(cantPay) + Number(noSpot);
  return (
    <>
      {note ? <YourNote text={note} /> : null}
      {lines.length && nothingElse ? (
        <T>{words.inTheWay({ cantPay, noSpot })}</T>
      ) : lines.length ? (
        <Group label={words.youSaid}>
          <Lines lines={lines} />
        </Group>
      ) : null}
    </>
  );
}

/** What it is and where, for one that has no name or place yet. Saved as they write. */
function Name({ pause }: { pause: PauseRecord }) {
  const { itemLabel, placeLabel } = pauseWords.notes.waiting;
  const [item, setItem] = useState(pause.item);
  const [place, setPlace] = useState<Place | null>(placeOf(pause));
  useSaved(
    () => void commit(nameWaiting(store.getData(), pause.id, { item, place }, now())),
    `${item}|${place}`,
  );
  return (
    <Groups>
      <Field
        label={itemLabel}
        placeholder={pauseWords.item.itemPlaceholder}
        value={item}
        onChangeText={setItem}
        maxLength={80}
        returnKeyType="done"
      />
      <Group label={placeLabel}>
        <Chips
          single
          label={placeLabel}
          options={toOptions(placeLabels)}
          value={place ? [place] : []}
          onChange={([picked = null]) => setPlace(picked)}
        />
      </Group>
    </Groups>
  );
}

const styles = StyleSheet.create({
  thing: { borderBottomWidth: 1 },
  answers: { gap: space.m, paddingBottom: space.l },
  undo: { alignSelf: "flex-start", paddingHorizontal: 0 },
});
