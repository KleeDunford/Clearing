import { hopeWords as words } from "@clearing/content/reframes";
import { changeHope, hopeOf } from "@clearing/core";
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
import { space, useTheme } from "@/theme";

/**
 * What they'd like to be able to do at home, in their own words, on a piece of paper. With `room`,
 * what they want that room for. It is only read here: this is no moment to change it.
 */
export function HopeNote({ room, level }: { room?: { id: Id; name: string }; level?: 1 }) {
  const data = useData();
  const text = room ? (data.rooms[room.id]?.purpose ?? "") : hopeOf(data);
  return (
    <View style={styles.note}>
      <T as="small" tone="inkSoft">
        {room ? words.room(room.name) : words.label}
      </T>
      <Written level={level}>{`“${text}”`}</Written>
    </View>
  );
}

/**
 * Their words with a quiet label over them, on a page about something else. One press changes or
 * removes them.
 */
export function HopeLine() {
  const text = hopeOf(useData());
  const { color, textScale } = useTheme();
  const [value, setValue, draft] = useDraft("hope:home", text);
  const [open, setOpen] = useState(false);
  /** What it said, once it is removed. */
  const [gone, setGone] = useState<string | null>(null);
  useSay(gone === null ? null : words.gone);

  const written = (next: string) => changeHope(store.getData(), next, now());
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
  return (
    <>
      <Tap
        onPress={() => setOpen(true)}
        accessibilityLabel={spoken(words.label, text, words.change)}
        style={styles.small}
      >
        <View style={styles.words}>
          <T as="small" tone="inkQuiet">
            {words.label}
          </T>
          <Written style={ownSize(textScale)}>{text}</Written>
        </View>
        <Icon name="chevron-right" size={20} color={color.inkQuiet} />
      </Tap>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={words.title}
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
    </>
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
