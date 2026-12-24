import { roomWords } from "@clearing/content/rooms";
import { startedWords } from "@clearing/content/sort";
import { notesIn, startedPlaces } from "@clearing/core";
import type { Room, RoomNote } from "@clearing/core";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Line, Lines, List, More, Section, T, Written } from "@/components";
import { useData } from "@/data";
import { now } from "@/services/clock";
import { space, useTheme } from "@/theme";
import { useDay } from "./dates";

const SHOWN = 3;

/** The small areas they started in this room and left, each a way to go on, and a way to start one. */
export function SortingHere({ room }: { room: Room }) {
  const router = useRouter();
  const words = roomWords.room.sorting;
  const started = startedPlaces(useData(), room.id, now()).slice(0, SHOWN);
  return (
    <Section title={words.title}>
      <Lines label={words.title}>
        {started.map((place) => (
          <Line
            key={place.route}
            title={place.area || words.noName}
            detail={startedWords.line(place)}
            onPress={() => router.push(place.route as Href)}
          />
        ))}
        <Line
          quiet
          title={words.start}
          right="plus"
          onPress={() => router.push(`/sort?room=${encodeURIComponent(room.id)}` as Href)}
        />
      </Lines>
    </Section>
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
