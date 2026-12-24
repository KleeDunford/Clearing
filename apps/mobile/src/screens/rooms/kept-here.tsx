import { roomWords } from "@clearing/content/rooms";
import { startedWords } from "@clearing/content/sort";
import { closeSpot, markPlace, notesIn, startedPlaces } from "@clearing/core";
import type { Id, Room, RoomNote, StartedPlace } from "@clearing/core";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Line, List, More, say, Section, Sheet, T, Written } from "@/components";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { space, useTheme } from "@/theme";
import { useDay } from "./dates";

const SHOWN = 3;

/**
 * Lines for the small areas they started in this room and left, and one to start another. A started
 * one can be gone on with, or closed: finished, or left the way it is.
 */
export function SortingHere({ room }: { room: Room }) {
  const router = useRouter();
  const data = useData();
  const words = roomWords.room.sorting;
  const started = startedPlaces(data, room.id, now()).slice(0, SHOWN);
  const [asking, setAsking] = useState<StartedPlace | null>(null);
  /** What they closed on this visit, to take back. */
  const [closed, setClosed] = useState<{ sortId: Id; said: string } | null>(null);
  const nameOf = (place: StartedPlace) => place.area || words.noName;

  const goOn = (place: StartedPlace) => router.push(place.route as Href);
  const close = (place: StartedPlace, how: "finished" | "left") => {
    void commit(closeSpot(store.getData(), place.sortId, how, now()));
    const said = words.said[how](nameOf(place));
    setClosed({ sortId: place.sortId!, said });
    setAsking(null);
    say(said);
  };
  return (
    <>
      {started.map((place) => (
        <Line
          key={place.route}
          title={nameOf(place)}
          detail={startedWords.line(place)}
          // One that is still open is closed on its own page.
          onPress={() => (place.sortId ? setAsking(place) : goOn(place))}
        />
      ))}
      {closed ? (
        <Line
          key={closed.sortId}
          quiet
          title={closed.said}
          detail={words.undo}
          right="rotate-ccw"
          onPress={() => {
            void commit(markPlace(store.getData(), closed.sortId, true, now()));
            setClosed(null);
          }}
        />
      ) : null}
      <Line
        title={words.start}
        onPress={() => router.push(`/sort?room=${encodeURIComponent(room.id)}` as Href)}
      />
      <Sheet
        open={!!asking}
        onClose={() => setAsking(null)}
        title={asking ? nameOf(asking) : ""}
        buttons={
          asking ? (
            <>
              <Button
                label={words.goOn}
                onPress={() => {
                  setAsking(null);
                  goOn(asking);
                }}
              />
              <Button
                kind="secondary"
                label={words.finished}
                onPress={() => close(asking, "finished")}
              />
              <Button kind="quiet" label={words.leave} onPress={() => close(asking, "left")} />
            </>
          ) : null
        }
      >
        {asking ? <T tone="inkSoft">{startedWords.line(asking)}</T> : null}
      </Sheet>
    </>
  );
}

/** Their own words about this room: after sorting here, and beside an answer on how it works. */
export function WrittenHere({ room }: { room: Room }) {
  const words = roomWords.room.written;
  const notes = notesIn(useData(), room.id);
  if (!notes.length) return null;
  const list = (some: RoomNote[]) => (
    <List style={styles.notes}>
      {some.map((note) => (
        <Note key={note.id} note={note} />
      ))}
    </List>
  );
  const older = notes.slice(SHOWN);
  return (
    <Section title={words.title}>
      {list(notes.slice(0, SHOWN))}
      {older.length ? <More label={words.earlier}>{list(older)}</More> : null}
    </Section>
  );
}

function Note({ note }: { note: RoomNote }) {
  const { color } = useTheme();
  const day = useDay();
  return (
    <View style={[styles.note, { borderBottomColor: color.line }]}>
      <Written>{note.text.trim()}</Written>
      <T as="small" tone="inkSoft">
        {roomWords.room.written.from(day(note.on), note.area)}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  notes: { gap: 0 },
  note: { gap: 2, paddingVertical: space.m, borderBottomWidth: 1 },
});
