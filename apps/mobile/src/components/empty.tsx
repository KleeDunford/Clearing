import { kitWords } from "@clearing/content/kit";
import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { gap, space, useDrawing } from "@/theme";
import { Spot } from "./art";
import type { SpotName } from "./art";
import { T } from "./text";

/** False on a page without a title of its own, such as one that is reached by an old link. */
export const HasTitle = createContext(true);

/**
 * A place with nothing in it yet: a drawing, a line or two, the one thing to do about it, and what
 * could grow here. The page around it keeps its own title. Where it has none, `title` is it.
 */
export function Empty({
  art,
  title,
  body,
  children,
  example,
}: {
  art?: SpotName;
  title?: string;
  body: string;
  /** A button, if there is something to do. */
  children?: ReactNode;
  /** One entry the way it could look (a taped card, a line), shown pale and marked "An example". */
  example?: ReactNode;
}) {
  const { spot } = useDrawing();
  const under = useContext(HasTitle);
  return (
    <View style={styles.wrap}>
      {art ? (
        <View style={styles.art}>
          <Spot name={art} size={spot} />
        </View>
      ) : null}
      <View style={styles.words}>
        {title ? <T as={under ? "heading" : "title"}>{title}</T> : null}
        <T tone="inkSoft">{body}</T>
      </View>
      {children}
      {example ? (
        <View style={styles.example}>
          <T as="small" tone="inkSoft">
            {kitWords.example}
          </T>
          <View style={styles.pale}>{example}</View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.l + space.xs },
  // A drawing has a little empty paper at its sides. The ink lines up with the words.
  art: { marginLeft: -space.s },
  words: { gap: gap.under },
  example: { gap: gap.under, marginTop: space.m },
  // Pale enough to be only an example, and still dark enough to read.
  pale: { opacity: 0.72, pointerEvents: "none" },
});
