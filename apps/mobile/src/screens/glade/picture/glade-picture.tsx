import type { AreaId, GladeView, ThingId } from "@clearing/core";
import { FLOWERS } from "@clearing/core";
import { describeGlade, glade, thingWords } from "@clearing/content/glade";
import { memo, useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Tap } from "@/components";
import { Enter } from "@/components/motion";
import { size as sizes } from "@/theme";
import { isThing, Thing, Visitor } from "../art/characters";
import { boxAt, GladeScene, SPOTS, THING_SIZE, VISITOR_SIZE } from "../art/scene";
import type { GladePhase, Spot } from "../art/scene";
import { visitors } from "../art/visitors";
import { Bit } from "./bits";
import { PaperEdge } from "./paper-edge";
import { isDark, isNight, presence, whereTheyStand } from "./places";

/** Each kind of flower has its own bed, so a patch never moves when another one is over. */
const BED: Record<string, number> = { bluebells: 0, poppies: 1, heather: 3, primroses: 4 };
const MEAL: Spot = { x: 392, y: 396, scale: 0.62 };

export interface GladePictureProps {
  width: number;
  height: number;
  /** The window is wider than the picture, so its sides show. */
  framed: boolean;
  phase: GladePhase;
  view: GladeView;
  /** Visits with something still to say or to ask. */
  waiting: readonly string[];
  calm: boolean;
  /** Off while another tab is in front: nothing moves, and newcomers wait to be seen arriving. */
  awake: boolean;
  onVisit: (visitId: string) => void;
  onThing: (thingId: ThingId) => void;
  onOpenSpot: () => void;
}

/**
 * The window into the wood. Kept apart from the sheets and memoised: it is the one heavy thing on
 * the screen, and it must not be drawn again because something opened over it.
 */
export const GladePicture = memo(function GladePicture({
  width,
  height,
  framed,
  phase,
  view,
  waiting,
  calm: stillness,
  awake,
  onVisit,
  onThing,
  onOpenSpot,
}: GladePictureProps) {
  const calm = stillness || !awake;
  const dim = isNight(phase);
  const areas: AreaId[] = ["glade", ...view.parts];
  const at = (spot: Spot, base: number) => boxAt(spot, base, width, height);
  const flowers = view.flowers.flatMap(({ kind }) =>
    FLOWERS.includes(kind as never) ? [{ kind, patch: BED[kind]! }] : [],
  );
  const meal = at(MEAL, THING_SIZE);

  return (
    <View style={{ width, height }}>
      <GladeScene
        width={width}
        height={height}
        phase={phase}
        areas={areas}
        spring={view.spring}
        flowers={flowers}
        calm={calm}
      >
        <View style={styles.over}>
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={describeGlade(view)}
            style={styles.over}
          />
          {/* Read out in this order; `z` puts whoever is nearer in front. */}
          {whereTheyStand(view.here, areas).map(({ visit, id, place }, i) => {
            const box = at({ ...place, scale: place.scale * presence(id) }, VISITOR_SIZE);
            if (visit.seenAt === null && !awake) return null;
            const says = waiting.includes(visit.id);
            const [left, top, side] = visitors[id].portrait;
            const head = (left + side / 2) / 200;
            const bubble = Math.max(26, box.size * 0.24);
            return (
              <Stands
                key={visit.id}
                box={box}
                z={place.y}
                label={glade.visitors.listen(id)}
                hint={says ? glade.visitors.unread : undefined}
                onPress={() => onVisit(visit.id)}
              >
                <Arrives when={visit.seenAt === null} index={i + 2}>
                  <Visitor
                    id={id}
                    size={box.size}
                    facing={place.facing}
                    pose={says ? "talk" : "rest"}
                    dim={dim}
                    calm={calm}
                  />
                  {says && (
                    <View
                      style={{
                        position: "absolute",
                        left:
                          (place.facing === "right" ? 1 - head : head) * box.size - bubble * 0.3,
                        top: (top / 200) * box.size - bubble * 0.92,
                      }}
                    >
                      <Bit name="says" size={bubble} phase={phase} />
                    </View>
                  )}
                </Arrives>
              </Stands>
            );
          })}
          {view.spots.map((id, i) => {
            const spot = SPOTS[i];
            const thing = id && isThing(id) ? id : null;
            if (!spot || (id && !thing)) return null;
            const box = at(spot, THING_SIZE);
            return (
              <Stands
                key={i}
                box={box}
                z={spot.y}
                label={thing ? capital(thingWords(thing).the) : glade.spots.open}
                onPress={() => (thing ? onThing(thing) : onOpenSpot())}
              >
                {thing ? (
                  <Thing id={thing} size={box.size} lit={isDark(phase)} dim={dim} />
                ) : (
                  <Bit name="openSpot" size={box.size} phase={phase} />
                )}
              </Stands>
            );
          })}
          {view.meal && (
            <View style={[styles.meal, { left: meal.left, top: meal.top, zIndex: MEAL.y }]}>
              <Bit name="meal" size={meal.size} phase={phase} />
            </View>
          )}
        </View>
      </GladeScene>
      <PaperEdge length={width} side="bottom" />
      {framed && <PaperEdge length={height} side="left" />}
      {framed && <PaperEdge length={height} side="right" />}
    </View>
  );
});

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Newcomers fade in, one after another. Whoever has been listened to is already there. */
function Arrives({ when, index, children }: { when: boolean; index: number; children: ReactNode }) {
  // Decided once, so nobody arrives again because they have been listened to.
  const [arriving] = useState(when);
  return arriving ? <Enter index={index}>{children}</Enter> : <View>{children}</View>;
}

/** Someone or something standing in the picture, with room round it for a finger. */
function Stands({
  box,
  z,
  label,
  hint,
  onPress,
  children,
}: {
  box: { left: number; top: number; size: number };
  z: number;
  label: string;
  hint?: string;
  onPress: () => void;
  children: ReactNode;
}) {
  const reach = Math.max(sizes.target, box.size);
  const aside = (reach - box.size) / 2;
  // The feet stay where they are; extra room goes evenly around the drawing.
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={hint ? `${label}. ${hint}` : label}
      style={{
        position: "absolute",
        left: box.left - aside,
        top: box.top - aside,
        width: reach,
        height: reach,
        padding: aside,
        borderRadius: reach * 0.3,
        zIndex: Math.round(z),
      }}
    >
      {children}
    </Tap>
  );
}

const styles = StyleSheet.create({
  over: { ...StyleSheet.absoluteFill, pointerEvents: "box-none" },
  meal: { position: "absolute", pointerEvents: "none" },
});
