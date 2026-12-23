/** Things, parts of the clearing and flowers. */
import type { FlowerName, PartName, ThingName } from "@clearing/core/glade";

export const THING_WORDS: Record<ThingName, { a: string; the: string; line: string }> = {
  basket: {
    a: "a basket",
    the: "the basket",
    line: "Round, and light to carry. It was here before anybody came.",
  },
  lantern: {
    a: "a lantern",
    the: "the lantern",
    line: "It gives a small yellow light. The moths are very pleased.",
  },
  stool: {
    a: "a stool",
    the: "the stool",
    line: "Three legs, so it never wobbles, whatever the ground is doing.",
  },
  stoneDish: {
    a: "a stone dish",
    the: "the stone dish",
    line: "Heavy, and cool to touch. It fills up when it rains.",
  },
  windChime: {
    a: "a wind chime",
    the: "the wind chime",
    line: "It has four notes, and the wind hasn't settled on a tune.",
  },
  teapot: {
    a: "a teapot",
    the: "the teapot",
    line: "Blue, with white leaves on the side. It pours a little to the left.",
  },
  umbrella: {
    a: "an umbrella",
    the: "the umbrella",
    line: "Big enough for two people, or a hedgehog and some friends.",
  },
  kite: {
    a: "a kite",
    the: "the kite",
    line: "Four colors, and a tail with bows on. It's waiting for a windy day.",
  },
};

export const PART_WORDS: Record<PartName, { name: string; the: string; line: string }> = {
  pond: {
    name: "The pond",
    the: "the pond",
    line: "Still water, with one flat stone to stand on. The heron comes for this. So does the otter, in time.",
  },
  orchard: {
    name: "The orchard",
    the: "the orchard",
    line: "Old apple trees, and a hollow one at the end. The owl has had her eye on it.",
  },
  hilltop: {
    name: "The hilltop",
    the: "the hilltop",
    line: "Grass and sky, and a view of the whole wood. The deer comes down from there.",
  },
  stream: {
    name: "The stream",
    the: "the stream",
    line: "Quick water over stones. The heron and the otter both like it, for different reasons.",
  },
};

export const FLOWER_WORDS: Record<FlowerName, { name: string; line: string }> = {
  bluebells: { name: "Bluebells", line: "Best in the shade. They all lean the same way." },
  primroses: { name: "Primroses", line: "Pale yellow, low down, and up before anyone." },
  poppies: { name: "Poppies", line: "Red, and thin as paper. They nod when somebody walks by." },
  heather: { name: "Heather", line: "Purple and springy. The bees will find it first." },
};
