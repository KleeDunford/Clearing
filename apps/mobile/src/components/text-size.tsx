import { kitWords } from "@clearing/content/kit";
import { patchMain, settingsOf } from "@clearing/core";
import type { TextSize } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { font, space, TEXT_SCALE, useTheme } from "@/theme";
import { Button } from "./button";
import { Group } from "./layout";
import { Tap } from "./pressable";
import { Sheet } from "./sheet";
import { T } from "./text";
import { Tiles } from "./tiles";

const words = kitWords.textSize;

/** The three sizes and a line to see them on. A press changes the whole app at once. */
export function TextSizes({ labelled = true }: { labelled?: boolean }) {
  const { textSize } = settingsOf(useData());
  const change = (size: TextSize) =>
    void commit([patchMain(store.getData(), "settings", { textSize: size }, now())]);
  const tiles = (
    <Tiles
      label={words.title}
      options={words.options}
      value={textSize}
      onChange={change}
      picture={(size) => <Letters size={25 * TEXT_SCALE[size] ** 1.6} />}
    />
  );
  return labelled ? (
    <Group label={words.title}>
      {tiles}
      <T>{words.sample}</T>
    </Group>
  ) : (
    <>
      {tiles}
      <T>{words.sample}</T>
    </>
  );
}

/** Two letters, as large as they are given and no larger. */
function Letters({ size }: { size: number }) {
  const { color } = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={1}
      style={{ fontFamily: font.serif, fontSize: size, lineHeight: size * 1.2, color: color.ink }}
    >
      Aa
    </Text>
  );
}

/**
 * "Aa", for the pages where people meet the app: nobody who can't read the first page would find
 * the setting. <Screen textSize> puts it beside Help. `word` says what it is, where there is room.
 */
export function TextSizeButton({ word, style }: { word?: boolean; style?: object }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Tap
        onPress={() => setOpen(true)}
        accessibilityLabel={words.title}
        style={[styles.button, style]}
      >
        <Letters size={22} />
        {word ? (
          <T as="label" tone="brand" numberOfLines={1}>
            {words.title}
          </T>
        ) : null}
      </Tap>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={words.title}
        buttons={<Button label={words.done} onPress={() => setOpen(false)} />}
      >
        <TextSizes labelled={false} />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.s,
  },
});
