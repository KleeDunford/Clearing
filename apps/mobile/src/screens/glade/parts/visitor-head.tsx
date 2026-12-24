import { visitorWords } from "@clearing/content/glade";
import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { space, useTheme } from "@/theme";
import { STANDS_AT, Visitor, VISITOR_SCALE, VisitorPortrait } from "../art/characters";
import type { VisitorArtId } from "../art/characters";
import { Forest } from "../art/forest";
import { isNight } from "../picture/places";
import { useGlade } from "../use-glade";
import { Aside } from "./prose";

/**
 * Whoever is speaking, close by, in the clearing as it is tonight: the same light, the same flowers
 * and paths as in the picture they were tapped in.
 */
export function VisitorHero({
  id,
  height,
  part,
  talks = true,
}: {
  id: VisitorArtId;
  height: number;
  /** The part of their story they are at. */
  part?: number;
  talks?: boolean;
}) {
  const { calm } = useTheme();
  const { view, phase } = useGlade();
  // The small ones come right up. Nobody's ears leave the picture.
  const tall = Math.round(height * (0.52 + 0.34 * VISITOR_SCALE[id]));
  return (
    <View>
      <Forest
        height={height}
        areas={["glade", ...view.parts]}
        spring={view.spring}
        flowers={[]}
        calm
      />
      <View style={[styles.stands, { top: height * 0.93 - tall * STANDS_AT }]}>
        <Visitor
          id={id}
          size={tall}
          facing="right"
          pose={talks ? "talk" : "rest"}
          part={part}
          dim={isNight(phase)}
          calm={calm}
        />
      </View>
    </View>
  );
}

/** Who is speaking, and which story this is. Without the picture, a small portrait stands beside it. */
export function VisitorHead({
  id,
  lines,
  portrait,
  part,
}: {
  id: VisitorArtId;
  /** Under the name: what they are like, or which story this is. */
  lines: readonly string[];
  portrait: boolean;
  part?: number;
}) {
  const words = (
    <View style={[styles.lines, portrait && styles.words]}>
      <T as={portrait ? "heading" : "title"} level={1}>
        {visitorWords(id).name}
      </T>
      {lines.map((line) => (
        <Aside key={line}>{line}</Aside>
      ))}
    </View>
  );
  return portrait ? (
    <View style={styles.beside}>
      <VisitorPortrait id={id} size={84} part={part} />
      {words}
    </View>
  ) : (
    words
  );
}

const styles = StyleSheet.create({
  stands: { position: "absolute", left: 0, right: 0, alignItems: "center", pointerEvents: "none" },
  beside: { flexDirection: "row", alignItems: "center", gap: space.l, marginBottom: space.s },
  // So that the frame a browser draws round the name stays clear of the line under it.
  lines: { gap: space.s },
  words: { flex: 1 },
});
