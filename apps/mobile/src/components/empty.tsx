import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { space } from "@/theme";
import { Spot } from "./art";
import type { SpotName } from "./art";
import { T } from "./text";

/** A place with nothing in it yet: a drawing, a line or two, and the one thing to do about it. */
export function Empty({
  art,
  title,
  body,
  children,
}: {
  art: SpotName;
  title?: string;
  body: string;
  /** A button, if there is something to do. */
  children?: ReactNode;
}) {
  return (
    <View style={styles.wrap}>
      <Spot name={art} size={140} />
      <View style={styles.words}>
        {title ? (
          <T as="heading" center>
            {title}
          </T>
        ) : null}
        <T tone="inkSoft" center>
          {body}
        </T>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", gap: space.l, paddingVertical: space.xl },
  words: { gap: space.s, maxWidth: 460 },
});
