/**
 * Every colour the visitors and things are painted with, by day. Nothing else in these folders
 * names a hex code. The night colours are worked out from the same list,
 * except the few at the bottom.
 */
export const paint = {
  ink: "#2B3830",
  inkSoft: "#6A6F61",
  paper: "#FBF6E9",
  /** The notebook page behind a portrait. */
  page: "#FBF6E9",
  shade: "#6F7F86",
  ground: "#3E5242",
  gleam: "#FFFDF5",

  // Robin
  olive: "#8E7B52",
  oliveDeep: "#5F5236",
  redbreast: "#DB7434",
  redbreastDeep: "#B4501F",
  slate: "#93A7AB",
  buff: "#D9C49C",
  legs: "#9A6A4C",

  // Hedgehog
  spine: "#6B5842",
  spineDeep: "#40342A",
  spineTip: "#EADCBD",
  muzzle: "#A98C68",
  nose: "#2A2624",

  // Rabbit
  hare: "#A58A66",
  hareDeep: "#6F5A42",
  earPink: "#D9A08C",

  // Heron
  heron: "#8FA3B0",
  heronDeep: "#566B7C",
  crest: "#2F3A46",
  bill: "#D6A24A",
  shank: "#8C8261",

  // Fox
  fox: "#CF6F33",
  foxDeep: "#994421",
  stocking: "#46362E",

  // Owl
  owl: "#A07A52",
  owlDeep: "#64482F",
  disc: "#D9C2A0",

  // Deer
  deer: "#BC8450",
  deerDeep: "#85552F",

  // Otter
  otter: "#86684D",
  otterDeep: "#54402F",
  throat: "#DCC9A6",

  // Traveler
  coat: "#6F8068",
  coatDeep: "#465646",
  straw: "#D4B373",
  pack: "#A8754A",
  packDeep: "#724B2E",
  blanket: "#B9584A",
  trousers: "#6A6152",
  skin: "#C08E6C",

  // Things
  iron: "#5C6862",
  flame: "#F2B84B",
  ember: "#E0752D",
  glow: "#FFF3CC",
  stone: "#A5A79C",
  water: "#6FA3AE",
  moss: "#7E9458",
  glaze: "#5E8790",
  glazeDeep: "#38606B",
  blanketDeep: "#8A392F",
} as const;

export type Colour = keyof typeof paint;
export type Tone = (colour: Colour) => string;

export const day: Tone = (colour) => paint[colour];

/** What moonlight does not simply cool: a flame, a shadow, and a page of the dark notebook. */
const night: Partial<Record<Colour, string>> = {
  flame: paint.flame,
  ember: paint.ember,
  glow: paint.glow,
  ground: "#0B1B1D",
  page: "#28463C",
};

/** Every colour by another light: how much of its red, green and blue is left, and what is added. */
const by =
  (red: [number, number], green: [number, number], blue: [number, number]): Tone =>
  (colour) => {
    const own = night[colour];
    if (own) return own;
    const n = parseInt(paint[colour].slice(1), 16);
    const channel = (shift: number, [gain, lift]: [number, number]) =>
      Math.round(((n >> shift) & 255) * gain + lift)
        .toString(16)
        .padStart(2, "0");
    return `#${channel(16, red)}${channel(8, green)}${channel(0, blue)}`;
  };

/** Moonlight: cooler and lower, with the lights held back so nothing glows but a flame. */
export const dusk: Tone = by([0.6, 8], [0.65, 13], [0.63, 20]);

/** By lamplight: a face on the dark page is there to be looked at, not to blend into a night. */
export const lamp: Tone = by([0.86, 4], [0.84, 6], [0.78, 8]);

/**
 * On a page of the dark notebook: a light line round everything, as in the margin drawings, so that
 * a thing keeps its shape when it is taken out of the picture and looked at by itself.
 */
const onDarkPage: Partial<Record<Colour, string>> = {
  ink: "#EDE6D2",
  inkSoft: "#C9CDB9",
  paper: "#2C463C",
  iron: "#6F7F76",
  packDeep: "#8F6240",
  oliveDeep: "#8A7A55",
};
export const chalk: Tone = (colour) => onDarkPage[colour] ?? lamp(colour);

/** The lights a visitor can be painted in, by name, so that each is worked out once and kept. */
export const TONES = { day, dusk, lamp };
