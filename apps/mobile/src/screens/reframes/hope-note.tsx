import { hopeWords as words } from "@clearing/content/reframes";
import { roomWords } from "@clearing/content/rooms";
import { changeHope, editRoom, hopeOf } from "@clearing/core";
import type { Id } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  Button,
  Field,
  Icon,
  LeftHere,
  ownSize,
  Sheet,
  spoken,
  T,
  Tap,
  useSay,
  Written,
} from "@/components";
import { commit, store, useData, useDraft } from "@/data";
import { now } from "@/services/clock";
import { OnPaper, space, useTheme } from "@/theme";

/**
 * What they'd like to be able to do at home, in their own words, and a way to change it or take it
 * away right where it is shown. With `room`, what they want that room for. It goes on a piece of
 * paper. `small` is for a page about something else: their words by themselves, and one press on
 * them.
 */
export function HopeNote({
  room,
  level,
  small,
}: {
  room?: { id: Id; name: string };
  level?: 1;
  small?: boolean;
}) {
  const data = useData();
  const { color, textScale } = useTheme();
  const text = room ? (data.rooms[room.id]?.purpose ?? "") : hopeOf(data);
  const [value, setValue, draft] = useDraft(`hope:${room?.id ?? "home"}`, text);
  const [open, setOpen] = useState(false);
  /** What it said, once it is taken away. */
  const [gone, setGone] = useState<string | null>(null);
  useSay(gone === null ? null : words.gone);

  const written = (next: string) =>
    room
      ? editRoom(store.getData(), room.id, { purpose: next }, now())
      : changeHope(store.getData(), next, now());
  const save = () => {
    void draft.save(written(value.trim()));
    setOpen(false);
  };
  const takeAway = () => {
    setGone(text);
    void draft.save(written(""));
    setOpen(false);
  };
  const putBack = () => {
    void commit(written(gone ?? ""));
    setGone(null);
  };

  if (gone !== null)
    return (
      <View>
        <T>{words.gone}</T>
        <Button kind="quiet" label={words.putBack} onPress={putBack} style={styles.link} />
      </View>
    );
  const label = room ? words.room(room.name) : words.label;
  return (
    <View style={styles.note}>
      {small ? (
        <Tap
          onPress={() => setOpen(true)}
          accessibilityLabel={spoken(label, `“${text}”`, words.change)}
          style={styles.small}
        >
          <Written tone="inkSoft" style={[styles.words, ownSize(textScale)]}>{`“${text}”`}</Written>
          <Icon name="chevron-right" color={color.inkQuiet} />
        </Tap>
      ) : (
        <>
          <T as="small" tone="inkSoft">
            {label}
          </T>
          <Written level={level}>{`“${text}”`}</Written>
          <Button
            kind="quiet"
            label={words.change}
            onPress={() => setOpen(true)}
            style={styles.link}
          />
        </>
      )}
      <OnPaper value={false}>
        <Sheet
          open={open}
          onClose={() => setOpen(false)}
          title={room ? roomWords.form.purpose.title : words.title}
          buttons={
            <>
              <Button label={words.save} onPress={save} needs={!value.trim() && words.missing} />
              <Button kind="quiet" label={words.takeAway} onPress={takeAway} />
            </>
          }
        >
          <LeftHere draft={draft} />
          <Field
            label={words.fieldLabel}
            value={value}
            onChangeText={setValue}
            maxLength={200}
            multiline
          />
        </Sheet>
      </OnPaper>
    </View>
  );
}

const styles = StyleSheet.create({
  note: { gap: space.xs },
  link: { alignSelf: "flex-start", paddingHorizontal: 0 },
  // One line of a page with a press as tall as any other: it reaches into the space round it.
  small: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
    paddingVertical: 10,
    marginVertical: -10,
  },
  words: { flexShrink: 1 },
});
