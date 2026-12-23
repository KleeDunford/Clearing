import type { Id, Memory, OwnWords, ThankYou } from "@clearing/core";
import { glade } from "@clearing/content/glade";
import { notebookWords, photoWords } from "@clearing/content/notebook";
import { beliefLabels } from "@clearing/content/reframes";
import type { ReactNode } from "react";
import { Image, StyleSheet, View } from "react-native";
import { Icon, Photo, T, Tap } from "@/components";
import { isVisitor, VisitorPortrait } from "@/screens/glade/art/characters";
import { usePhoto } from "@/services/photos";
import { font, space, type, useTheme } from "@/theme";
import { Taped } from "./taped";

/** What the person wrote themselves, in the notebook's own hand. */
export function Written({ children }: { children: string }) {
  const { textScale } = useTheme();
  return (
    <T
      style={{
        fontFamily: font.serifItalic,
        fontSize: type.heading.size * textScale,
        lineHeight: type.heading.line * textScale,
        letterSpacing: 0,
      }}
    >
      {children}
    </T>
  );
}

/** With `onPress`, an entry opens to be changed, and a pencil says so. Without it, it is words on a page. */
function Entry({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress?: () => void;
  children: ReactNode;
}) {
  const { color } = useTheme();
  if (!onPress) return <View style={styles.words}>{children}</View>;
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={label}
      accessibilityHint={notebookWords.edit}
      style={styles.entry}
    >
      <View style={styles.words}>{children}</View>
      <Icon name="edit-2" size={18} color={color.inkQuiet} />
    </Tap>
  );
}

/** The photo with square corners, as a print has. */
function Print({ id, item }: { id: Id; item: string }) {
  const uri = usePhoto(id);
  // The shared Photo says so when it isn't on this device.
  if (!uri) return <Photo id={id} item={item} />;
  return (
    <Image
      source={{ uri }}
      accessibilityLabel={photoWords.label(item)}
      resizeMode="cover"
      style={styles.print}
    />
  );
}

/** A photo stuck to the page with the sentence under it, or the sentence by itself. */
export function MemoryEntry({
  memory,
  tilt,
  onPress,
}: {
  memory: Memory;
  tilt: number;
  onPress?: () => void;
}) {
  const { item, sentence, photoId } = memory;
  return (
    <View style={styles.memory}>
      {photoId ? (
        <Taped tilt={tilt}>
          <Print id={photoId} item={item} />
        </Taped>
      ) : null}
      <Entry
        label={[item, sentence].filter(Boolean).join(". ") || photoWords.label("")}
        onPress={onPress}
      >
        {item ? <T as="strong">{item}</T> : null}
        {sentence ? <Written>{sentence}</Written> : null}
      </Entry>
    </View>
  );
}

export function WordsEntry({ words, onPress }: { words: OwnWords; onPress?: () => void }) {
  return (
    <Entry label={words.text} onPress={onPress}>
      <Written>{words.text}</Written>
      {words.belief ? (
        <T as="small" tone="inkSoft">
          {beliefLabels[words.belief].label}
        </T>
      ) : null}
    </Entry>
  );
}

export function NoteEntry({ note }: { note: ThankYou }) {
  const { visitorId, thingId, text } = note;
  if (!isVisitor(visitorId)) return null;
  return (
    <View style={styles.note}>
      <VisitorPortrait id={visitorId} size={72} />
      <View style={styles.words}>
        <Written>{text}</Written>
        <T as="small" tone="inkSoft">
          {glade.thankYous.from(visitorId, thingId)}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  entry: { flexDirection: "row", alignItems: "flex-start", gap: space.m, paddingVertical: space.s },
  words: { flex: 1, gap: space.xs },
  memory: { gap: space.m },
  print: { width: "100%", aspectRatio: 4 / 3 },
  note: { flexDirection: "row", alignItems: "flex-start", gap: space.l, paddingVertical: space.s },
});
