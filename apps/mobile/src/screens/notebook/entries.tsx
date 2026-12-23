import type { Id, Memory, OwnWords, ThankYou } from "@clearing/core";
import { glade } from "@clearing/content/glade";
import { notebookWords, photoWords } from "@clearing/content/notebook";
import { beliefLabels } from "@clearing/content/reframes";
import { useEffect, useState } from "react";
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
  above,
  children,
}: {
  label: string;
  onPress?: () => void;
  /** Over the words, and part of what can be pressed. */
  above?: ReactNode;
  children: ReactNode;
}) {
  const { color } = useTheme();
  if (!onPress)
    return (
      <View style={styles.entry}>
        {above}
        <View style={styles.words}>{children}</View>
      </View>
    );
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={label}
      accessibilityHint={notebookWords.edit}
      style={styles.entry}
    >
      {above}
      <View style={styles.row}>
        <View style={styles.words}>{children}</View>
        <Icon name="edit-2" size={18} color={color.inkQuiet} />
      </View>
    </Tap>
  );
}

/** Most photos from a phone are taller than wide. Shown in their own shape, nobody loses their head. */
const TALLEST = 3 / 4;
const WIDEST = 3 / 2;
function useShape(uri: string | null, tallest: number) {
  const [shape, setShape] = useState(4 / 3);
  useEffect(() => {
    if (!uri) return;
    let wanted = true;
    Image.getSize(
      uri,
      (width, height) => {
        if (wanted && width && height)
          setShape(Math.min(WIDEST, Math.max(tallest, width / height)));
      },
      () => {},
    );
    return () => {
      wanted = false;
    };
  }, [uri, tallest]);
  return shape;
}

/** The photo with square corners, as a print has. */
function Print({ id, item, tallest }: { id: Id; item: string; tallest: number }) {
  const uri = usePhoto(id);
  const aspectRatio = useShape(uri, tallest);
  // The shared Photo says so when it isn't on this device.
  if (!uri) return <Photo id={id} item={item} />;
  return (
    <Image
      source={{ uri }}
      accessibilityLabel={photoWords.label(item)}
      resizeMode="cover"
      style={[styles.print, { aspectRatio }]}
    />
  );
}

/** A photo stuck to the page with the sentence under it, or the sentence by itself. */
export function MemoryEntry({
  memory,
  tilt,
  square,
  onPress,
}: {
  memory: Memory;
  tilt: number;
  /** On the front page, where a tall photo would push everything else away. */
  square?: boolean;
  onPress?: () => void;
}) {
  const { item, sentence, photoId } = memory;
  return (
    <Entry
      label={[photoId ? photoWords.label(item) : item, sentence].filter(Boolean).join(". ")}
      onPress={onPress}
      above={
        photoId ? (
          <View style={styles.photo}>
            <Taped tilt={tilt}>
              <Print id={photoId} item={item} tallest={square ? 1 : TALLEST} />
            </Taped>
          </View>
        ) : null
      }
    >
      {item ? <T as="strong">{item}</T> : null}
      {sentence ? <Written>{sentence}</Written> : null}
    </Entry>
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
  entry: { gap: space.m, paddingVertical: space.s },
  row: { flexDirection: "row", alignItems: "flex-start", gap: space.m },
  words: { flex: 1, gap: space.xs },
  // A print, not a poster, on a tablet or a computer.
  photo: { width: "100%", maxWidth: 420 },
  print: { width: "100%" },
  note: { flexDirection: "row", alignItems: "flex-start", gap: space.l, paddingVertical: space.s },
});
