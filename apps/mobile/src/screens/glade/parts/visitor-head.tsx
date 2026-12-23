import { visitorWords } from "@clearing/content/glade";
import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { space } from "@/theme";
import { VisitorPortrait } from "../art/characters";
import type { VisitorArtId } from "../art/characters";
import { Aside, Rule } from "./prose";

/** Who is speaking, at the top of their page. On a small screen the words get the room instead. */
export function VisitorHead({
  id,
  lines,
  portrait,
  compact,
}: {
  id: VisitorArtId;
  /** Under the name: what they are like, or which story this is. */
  lines: readonly string[];
  portrait: number;
  compact?: boolean;
}) {
  const center = !compact;
  return (
    <>
      <View style={compact ? styles.beside : styles.above}>
        <VisitorPortrait id={id} size={compact ? 84 : portrait} />
        <View style={compact && styles.words}>
          <T as={compact ? "heading" : "title"} center={center}>
            {visitorWords(id).name}
          </T>
          {lines.map((line) => (
            <Aside key={line} center={center}>
              {line}
            </Aside>
          ))}
        </View>
      </View>
      {center && <Rule />}
    </>
  );
}

const styles = StyleSheet.create({
  above: { alignItems: "center", gap: space.m },
  beside: { flexDirection: "row", alignItems: "center", gap: space.l, marginBottom: space.s },
  words: { flex: 1 },
});
