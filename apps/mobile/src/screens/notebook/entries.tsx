import { partOf } from "@clearing/core";
import type { Id, KeptThought, Memory, OwnWords, ThankYou } from "@clearing/core";
import { glade } from "@clearing/content/glade";
import { notebookWords, photoWords } from "@clearing/content/notebook";
import { beliefLabels, lineToKeep } from "@clearing/content/reframes";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Image, StyleSheet, View } from "react-native";
import { Icon, Photo, spoken, T, Tap, Taped, Written } from "@/components";
import { Spot } from "@/components/art";
import { useData, useToday } from "@/data";
import { isVisitor, VisitorPortrait } from "@/screens/glade/art/characters";
import { dateName } from "@/screens/reflect/when";
import { usePhoto } from "@/services/photos";
import { space, useTheme } from "@/theme";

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

/**
 * One memory: a card taped to the page, with the photo on it or a small drawing, what it was, and
 * their sentence, which is what the eye goes to. With `onPress` it opens to be changed, and a
 * pencil says so.
 */
export function MemoryEntry({
  memory: { item, sentence, photoId },
  tilt,
  square,
  onPress,
}: {
  memory: Pick<Memory, "item" | "sentence" | "photoId">;
  tilt: number;
  /** On the front page, where a tall photo would push everything else away. */
  square?: boolean;
  onPress?: () => void;
}) {
  const label = spoken(photoId ? photoWords.label(item) : item, sentence);
  return (
    <Pressed label={label} onPress={onPress}>
      <Taped tilt={tilt} style={styles.card}>
        {photoId ? <Print id={photoId} item={item} tallest={square ? 1 : TALLEST} /> : null}
        {/* The sentence has the whole width of the card: it is what they come back for. */}
        <View style={[styles.row, styles.name]}>
          {photoId ? null : <Spot name="photo" size={56} trim="square" />}
          <View style={styles.words}>
            {item ? <T as="strong">{item}</T> : <Written>{sentence}</Written>}
          </View>
          {onPress ? <Pencil /> : null}
        </View>
        {item && sentence ? <Written>{sentence}</Written> : null}
      </Taped>
    </Pressed>
  );
}

/** A rule, on the lines of a page. */
export const RuleEntry = ({ rule, onPress }: { rule: OwnWords; onPress?: () => void }) => (
  <Words text={rule.text} onPress={onPress} />
);

/**
 * A thought to read again. One from an evening has its date, and opens that day. One they asked not
 * to see again says so: it can be shown again from its own page.
 */
export function ThoughtEntry({
  thought: { text, question, belief, on, from, notAgain },
  onPress,
}: {
  thought: KeptThought;
  onPress?: () => void;
}) {
  const today = useToday();
  const under = notAgain
    ? notebookWords.reframe.putAside
    : belief
      ? beliefLabels[belief].label
      : from.collection === "reflections" && dateName(on, today);
  return <Words over={question} text={lineToKeep(text)} under={under} onPress={onPress} />;
}

function Words({
  over,
  text,
  under,
  onPress,
}: {
  /** The question it is the answer to. */
  over?: string;
  text: string;
  under?: string | false;
  onPress?: () => void;
}) {
  return (
    <Pressed label={spoken(over, text, under)} onPress={onPress}>
      <View style={styles.row}>
        <View style={styles.words}>
          {over ? (
            <T as="small" tone="inkSoft">
              {over}
            </T>
          ) : null}
          <Written ruled>{text}</Written>
          {under ? (
            <T as="small" tone="inkSoft">
              {under}
            </T>
          ) : null}
        </View>
        {onPress ? <Pencil /> : null}
      </View>
    </Pressed>
  );
}

export function NoteEntry({ note }: { note: ThankYou }) {
  const { visitorId, thingId, text, journalDate } = note;
  // As they were on the day they wrote it.
  const visit = useData().visits[`${journalDate}:${visitorId}`];
  if (!isVisitor(visitorId)) return null;
  return (
    <View style={styles.note}>
      <VisitorPortrait id={visitorId} size={72} part={visit && partOf(visit)} />
      <View style={styles.words}>
        <Written>{text}</Written>
        <T as="small" tone="inkSoft">
          {glade.thankYous.from(visitorId, thingId)}
        </T>
      </View>
    </View>
  );
}

/** With `onPress`, an entry opens to be changed. Without it, it is words on a page. */
function Pressed({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress?: () => void;
  children: ReactNode;
}) {
  if (!onPress) return children;
  return (
    <Tap onPress={onPress} accessibilityLabel={label} accessibilityHint={notebookWords.edit}>
      {children}
    </Tap>
  );
}

function Pencil() {
  const { color } = useTheme();
  return <Icon name="edit-2" size={18} color={color.inkQuiet} />;
}

const styles = StyleSheet.create({
  card: { padding: space.l, gap: space.s },
  name: { alignItems: "center" },
  row: { flexDirection: "row", alignItems: "flex-start", gap: space.m },
  words: { flex: 1, gap: space.xs },
  print: { width: "100%" },
  note: { flexDirection: "row", alignItems: "flex-start", gap: space.l, paddingVertical: space.s },
});
