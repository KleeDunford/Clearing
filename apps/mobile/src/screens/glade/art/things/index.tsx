import { View } from "react-native";
import { Art, decorative, lineWeight, once } from "../visitors/art";
import { chalk, day, dusk } from "../visitors/palette";
import { pen } from "../visitors/pen";
import { things } from "./things";

export type ThingArtId = keyof typeof things;
/** Whether there is a drawing for this id. */
export const isThing = (id: string): id is ThingArtId => Object.keys(things).includes(id);

export function thingMarks(
  id: ThingArtId,
  { lit = false, dim = false, onDark = false, weight = 1 } = {},
) {
  const [layer] = once(`${id}/${lit}/${dim}/${onDark}/${weight}`, () => {
    const { draw, shadow } = things[id];
    const paper = pen(onDark ? chalk : dim ? dusk : day, weight);
    paper.haze(shadow[0] + 1, 110, shadow[1] * 1.15, shadow[1] * 0.15, "ground", 0.55);
    draw(paper, lit);
    return paper.layers;
  });
  return layer!.marks;
}

/** A thing in the glade. Decorative: give the button around it the label. */
export function Thing({
  id,
  size,
  lit = false,
  dim = false,
  onDark = false,
}: {
  id: ThingArtId;
  /** Width and height of the box it is drawn in. Its base is at STANDS_AT. */
  size: number;
  /** Lights the lantern. The other things have nothing to light. */
  lit?: boolean;
  /** In the picture at night. */
  dim?: boolean;
  /** By itself on a dark page: with a light line, like the margin drawings. */
  onDark?: boolean;
}) {
  return (
    <View {...decorative} style={{ width: size, height: size, pointerEvents: "none" }}>
      <Art
        marks={thingMarks(id, { lit, dim, onDark, weight: lineWeight(size) })}
        size={size}
        box="0 0 120 120"
      />
    </View>
  );
}
