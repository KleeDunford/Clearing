import { View } from "react-native";
import { Sketch } from "@/components/art";
import { Art, decorative, lineWeight, once } from "../visitors/art";
import { day, dusk } from "../visitors/palette";
import { pen } from "../visitors/pen";
import { lanternLit, thingDrawings } from "./drawings";
import { things } from "./things";

export type ThingArtId = keyof typeof things;
/** Whether there is a drawing for this id. */
export const isThing = (id: string): id is ThingArtId => Object.keys(things).includes(id);

export function thingMarks(id: ThingArtId, { lit = false, dim = false, weight = 1 } = {}) {
  const [layer] = once(`${id}/${lit}/${dim}/${weight}`, () => {
    const { draw, shadow } = things[id];
    const paper = pen(dim ? dusk : day, weight);
    paper.haze(shadow[0] + 1, 110, shadow[1] * 1.15, shadow[1] * 0.15, "ground", 0.55);
    draw(paper, lit);
    return paper.layers;
  });
  return layer!.marks;
}

/**
 * A thing from the glade. In the picture it is painted. By itself on a page, which is what `onDark`
 * says, it is drawn in ink like everything on paper. Decorative: give the button around it the label.
 */
export function Thing({
  id,
  size,
  lit = false,
  dim = false,
  onDark,
}: {
  id: ThingArtId;
  /** Width and height of the box it is drawn in. Its base is at STANDS_AT. */
  size: number;
  /** Lights the lantern. The other things have nothing to light. */
  lit?: boolean;
  /** In the picture at night. */
  dim?: boolean;
  /** By itself on a page, light (false) or dark (true). Left out, it is in the picture. */
  onDark?: boolean;
}) {
  return (
    <View {...decorative} style={{ width: size, height: size, pointerEvents: "none" }}>
      {onDark === undefined ? (
        <Art
          marks={thingMarks(id, { lit, dim, weight: lineWeight(size) })}
          size={size}
          box="0 0 120 120"
        />
      ) : (
        <Sketch
          drawing={lit && id === "lantern" ? lanternLit : thingDrawings[id]}
          size={size}
          dark={onDark}
        />
      )}
    </View>
  );
}
