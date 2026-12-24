import { glade, visitorWords } from "@clearing/content/glade";
import type { StorySoFar, VisitorName } from "@clearing/core";
import { notesSoFar } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { T, Tap } from "@/components";
import { useData, useToday } from "@/data";
import { space } from "@/theme";
import { isThing, isVisitor, VisitorPortrait } from "./art/characters";
import { BookPage } from "./parts/book-page";
import { Aside, Prose } from "./parts/prose";
import { usePlates } from "./parts/plates";
import { useRoom } from "./parts/use-room";
import { VisitorHead, VisitorHero } from "./parts/visitor-head";

export type Story = StorySoFar;

/** Everyone met so far, like the plates at the back of a nature book. Each opens their story. */
export function StoryShelf({
  stories,
  onOpen,
}: {
  stories: readonly Story[];
  onOpen: (visitorId: VisitorName) => void;
}) {
  const { wide } = usePlates(space.l);
  return (
    <View style={styles.shelf}>
      {stories.map(({ visitorId, heard, over, part }) => {
        const { name, title } = visitorWords(visitorId);
        const far = glade.stories.far(heard, over);
        return (
          <Tap
            key={visitorId}
            onPress={() => onOpen(visitorId)}
            accessibilityLabel={`${name}. ${title}. ${far}`}
            style={[styles.plate, { width: wide }]}
          >
            <VisitorPortrait id={visitorId} size={wide} part={part} />
            <View style={styles.caption}>
              <T as="label" center>
                {glade.stories.caption(visitorId)}
              </T>
              <T as="small" tone="inkSoft" center>
                {far}
              </T>
            </View>
          </Tap>
        );
      })}
    </View>
  );
}

/** One visitor's story as far as it has been told, and the notes they have written. */
export function StoryPage({
  open,
  story: { visitorId, heard, over, part },
  onClose,
}: {
  open: boolean;
  story: Story;
  onClose: () => void;
}) {
  const data = useData();
  const today = useToday();
  const { small, hero } = useRoom();
  const words = visitorWords(visitorId);
  const notes = notesSoFar(data, today).filter(
    (n) => n.visitorId === visitorId && isThing(n.thingId),
  );
  if (!isVisitor(visitorId)) return null;
  return (
    <BookPage
      open={open}
      onClose={onClose}
      hero={!small && <VisitorHero id={visitorId} height={hero} part={part} talks={false} />}
    >
      <VisitorHead id={visitorId} lines={[words.character]} portrait={small} part={part} />
      <T as="heading">{words.title}</T>
      {words.story.slice(0, heard).map((told, i) => (
        <View key={i} style={styles.part}>
          <Aside>{glade.stories.part(i + 1)}</Aside>
          <Prose>{told}</Prose>
        </View>
      ))}
      <T tone="inkSoft">{over ? glade.stories.over : glade.stories.going}</T>
      {notes.length > 0 && (
        <View style={styles.notes}>
          <T as="heading">{glade.thankYous.title}</T>
          {notes.map((n) => (
            <View key={n.id} style={styles.part}>
              <Aside>{glade.thankYous.from(n.visitorId, n.thingId)}</Aside>
              <Prose>{n.text}</Prose>
            </View>
          ))}
        </View>
      )}
    </BookPage>
  );
}

const styles = StyleSheet.create({
  shelf: { flexDirection: "row", flexWrap: "wrap", columnGap: space.l, rowGap: space.xl },
  plate: { alignItems: "center", gap: space.s, borderRadius: 16 },
  // The words may be a little wider than the picture over them.
  caption: { marginHorizontal: -space.xs },
  part: { gap: space.xs },
  notes: { gap: space.l, marginTop: space.m },
});
