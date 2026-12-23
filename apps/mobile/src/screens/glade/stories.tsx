import { glade, visitorWords } from "@clearing/content/glade";
import type { storiesSoFar, VisitorName } from "@clearing/core";
import { list } from "@clearing/core";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { T, Tap } from "@/components";
import { useData } from "@/data";
import { size, space, useTheme } from "@/theme";
import { isVisitor, VisitorPortrait } from "./art/characters";
import { BookPage } from "./parts/book-page";
import { Aside, Prose, Rule } from "./parts/prose";

export type Story = ReturnType<typeof storiesSoFar>[number];

/** Everyone met so far, like the plates at the back of a nature book. Each opens their story. */
export function StoryShelf({
  stories,
  onOpen,
}: {
  stories: readonly Story[];
  onOpen: (visitorId: VisitorName) => void;
}) {
  const { textScale } = useTheme();
  const { width } = useWindowDimensions();
  const room = Math.min(width - 2 * (space.xl - 2), size.page);
  const columns = Math.max(2, Math.floor((room + space.l) / (104 * textScale + space.l)));
  const wide = (room - (columns - 1) * space.l) / columns;
  const portrait = Math.min(wide, 128);
  return (
    <View style={styles.shelf}>
      {stories.map(({ visitorId, heard, over }) => {
        const { name, title } = visitorWords(visitorId);
        const far = glade.stories.far(heard, over);
        return (
          <Tap
            key={visitorId}
            onPress={() => onOpen(visitorId)}
            accessibilityLabel={`${name}. ${title}. ${far}`}
            style={[styles.plate, { width: wide }]}
          >
            <VisitorPortrait id={visitorId} size={portrait} />
            <View>
              <T as="label" center>
                {name}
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
  story: { visitorId, heard, over },
  onClose,
}: {
  open: boolean;
  story: Story;
  onClose: () => void;
}) {
  const data = useData();
  const words = visitorWords(visitorId);
  const notes = list(data, "thankYous").filter((n) => n.visitorId === visitorId);
  if (!isVisitor(visitorId)) return null;
  return (
    <BookPage open={open} onClose={onClose}>
      <View style={styles.head}>
        <VisitorPortrait id={visitorId} size={168} />
        <View>
          <T as="title" center>
            {words.name}
          </T>
          <Aside center>{words.character}</Aside>
        </View>
        <Rule />
        <T as="heading" center>
          {words.title}
        </T>
      </View>
      {words.story.slice(0, heard).map((part, i) => (
        <View key={i} style={styles.part}>
          <Aside>{glade.stories.part(i + 1)}</Aside>
          <Prose>{part}</Prose>
        </View>
      ))}
      <T tone="inkSoft">{over ? glade.stories.over : glade.stories.going}</T>
      {notes.length > 0 && (
        <View style={styles.notes}>
          <Rule />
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
  head: { alignItems: "center", gap: space.m },
  part: { gap: space.xs },
  notes: { gap: space.l, marginTop: space.m },
});
