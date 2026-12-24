import type { AreaId, GladeView, ThingId } from "@clearing/core";
import { FLOWERS, partOf } from "@clearing/core";
import { describeGlade } from "@clearing/content/glade";
import { memo, useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Tap } from "@/components";
import { Enter } from "@/components/motion";
import { isThing, STANDS_AT, Thing, Visitor } from "../art/characters";
import { boxAt, GladeScene, PaperEdge, SPOTS, THING_SIZE, VISITOR_SIZE } from "../art/scene";
import type { GladePhase, Spot } from "../art/scene";
import { decorative } from "../art/visitors/art";
import { Bit } from "./bits";
import { isDark, isNight, nearer, presence, whereTheyStand } from "./places";

/** Each kind of flower has its own bed, so a patch never moves when another one is over. */
const BED: Record<string, number> = { bluebells: 0, poppies: 1, heather: 3, primroses: 4 };
const MEAL: Spot = { x: 392, y: 396, scale: 0.62 };
/** In the open grass at the front, between the two nearest spots. */
const BIRDS: Spot = { x: 398, y: 488, scale: 1.25 };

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
}: GladePictureProps) {
  const calm = stillness || !awake;
  const dim = isNight(phase);
  const areas: AreaId[] = ["glade", ...view.parts];
  const at = (spot: Spot, base: number) => boxAt(spot, base, width, height, STANDS_AT);
  const flowers = view.flowers.flatMap(({ kind }) =>
    FLOWERS.includes(kind as never) ? [{ kind, patch: BED[kind]! }] : [],
  );
  const extras = [
    ...(view.meal ? [{ name: "meal" as const, spot: MEAL }] : []),
    ...(view.birds ? [{ name: "birds" as const, spot: BIRDS }] : []),
  ];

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
            if (visit.seenAt === null && !awake) return null;
            const says = waiting.includes(visit.id);
            const box = at(says ? nearer(place) : place, VISITOR_SIZE * presence(id));
            return (
              <Stands key={visit.id} box={box} z={place.y} onPress={() => onVisit(visit.id)}>
                <Arrives when={visit.seenAt === null} index={i + 2}>
                  <Visitor
                    id={id}
                    size={box.size}
                    facing={place.facing}
                    pose={says ? "talk" : "rest"}
                    part={partOf(visit)}
                    dim={dim}
                    calm={calm}
                  />
                </Arrives>
              </Stands>
            );
          })}
          {view.spots.map((id, i) => {
            const spot = SPOTS[i];
            const thing = id && isThing(id) ? id : null;
            if (!spot || (id && !thing)) return null;
            const box = at(spot, THING_SIZE);
            if (!thing)
              return (
                <Lies key={i} box={box} z={spot.y}>
                  <Bit name="openSpot" size={box.size} phase={phase} />
                </Lies>
              );
            return (
              <Stands key={i} box={box} z={spot.y} onPress={() => onThing(thing)}>
                <Thing id={thing} size={box.size} lit={isDark(phase)} dim={dim} />
              </Stands>
            );
          })}
          {extras.map(({ name, spot }) => {
            const box = at(spot, THING_SIZE);
            return (
              <Lies key={name} box={box} z={spot.y}>
                <Bit name={name} size={box.size} phase={phase} />
              </Lies>
            );
          })}
        </View>
      </GladeScene>
      <PaperEdge length={width} side="bottom" />
      {framed && <PaperEdge length={height} side="left" />}
      {framed && <PaperEdge length={height} side="right" />}
    </View>
  );
});

/** Newcomers fade in, one after another. Whoever has been listened to is already there. */
function Arrives({ when, index, children }: { when: boolean; index: number; children: ReactNode }) {
  // Decided once, so nobody arrives again because they have been listened to.
  const [arriving] = useState(when);
  return arriving ? <Enter index={index}>{children}</Enter> : <View>{children}</View>;
}

interface In {
  box: ReturnType<typeof boxAt>;
  z: number;
  children: ReactNode;
}

/**
 * Someone or something standing in the picture, with room round it for a finger. Only for fingers:
 * the picture is read out as one, and everybody and everything in it has a line of its own below.
 */
function Stands({
  box: { left, top, size, reach },
  z,
  onPress,
  children,
}: In & { onPress: () => void }) {
  return (
    <Tap
      onPress={onPress}
      {...decorative}
      tabIndex={-1}
      style={{
        position: "absolute",
        left: left - reach,
        top: top - reach,
        padding: reach,
        borderRadius: size * 0.3,
        zIndex: Math.round(z),
      }}
    >
      {children}
    </Tap>
  );
}

/** Something to look at. */
const Lies = ({ box: { left, top }, z, children }: In) => (
  <View style={[styles.lies, { left, top, zIndex: Math.round(z) }]}>{children}</View>
);

const styles = StyleSheet.create({
  over: { ...StyleSheet.absoluteFill, pointerEvents: "box-none" },
  lies: { position: "absolute", pointerEvents: "none" },
});
