/**
 * The paints, mixed four times: the same drawing in four lights.
 *
 * Nothing is pure white or pure black. By day the lightest thing is bare paper; at night the
 * lightest thing is the small lamp by the spring, and everything else stays low, because this is
 * looked at in bed.
 */
export type Phase = "dawn" | "day" | "dusk" | "night";

const day = {
  sky: "#C6DADB",
  skyLow: "#F9F1DA",
  cloud: "#FBF6E9",
  far: "#A5C0AC",
  farther: "#BCD1BC",
  mist: "#FAF3DF",

  leafFar: "#8FB08C",
  shadeFar: "#6E947A",
  lightFar: "#C3D197",
  leaf: "#7C9F5E",
  shade: "#4B7150",
  light: "#C2CC7F",
  leafNear: "#4F7748",
  shadeNear: "#2F5138",
  lightNear: "#98B260",

  bark: "#CDBC9C",
  barkShade: "#6E6250",
  barkFar: "#A39C86",

  grassLit: "#F8F0CF",
  grass: "#D3D898",
  grassShade: "#A3B973",
  grassDeep: "#6D9159",
  path: "#EADAB0",
  pathShade: "#BBAE7C",
  shadow: "#5F7F66",

  water: "#C3DDD9",
  waterDeep: "#7BABAF",
  glint: "#FFFBEF",
  stone: "#D2CABA",
  stoneShade: "#8C8577",
  moss: "#8CA251",

  ink: "#2B3A2E",
  inkFar: "#5F7A68",
  rim: "#FFF6D8",
  sun: "#FFF1C2",
  lamp: "#FFD98A",

  blossom: "#F6DCD2",
  fruit: "#C5563C",
  bluebell: "#839CDB",
  bluebellShade: "#566FB9",
  primrose: "#F6E48E",
  primroseHeart: "#DFA93B",
  poppy: "#DB6446",
  poppyHeart: "#3B2F33",
  heather: "#B77FB0",
  heatherShade: "#8A5688",
};
export type Tone = keyof typeof day;
export type Palette = Record<Tone, string>;

const dawn: Palette = {
  ...day,
  sky: "#BFCBDD",
  skyLow: "#FBDFC9",
  cloud: "#F7DCD3",
  far: "#B4C1CC",
  farther: "#D3CFD6",
  mist: "#F8E9E2",

  leafFar: "#93AAA0",
  shadeFar: "#7A9399",
  lightFar: "#D5CFB4",
  leaf: "#7F9B7A",
  shade: "#56756D",
  light: "#D3CB9B",
  leafNear: "#547566",
  shadeNear: "#36544F",
  lightNear: "#A3AF7E",

  bark: "#B09A8C",
  barkShade: "#6A5C5C",
  barkFar: "#A19AA0",

  grassLit: "#FCEBD2",
  grass: "#D6D8B0",
  grassShade: "#A3B796",
  grassDeep: "#718F7C",
  path: "#EEDCC6",
  pathShade: "#BBA694",
  shadow: "#6C7F92",

  water: "#C3D3DD",
  waterDeep: "#7D9FB0",
  glint: "#FFF3E6",
  stone: "#D3C8C2",
  stoneShade: "#8B8589",
  moss: "#8F9F68",

  ink: "#31403F",
  inkFar: "#6F8389",
  rim: "#FFE3C4",
  sun: "#FFDDB8",
};

const dusk: Palette = {
  ...day,
  sky: "#8E8CAE",
  skyLow: "#E2AC80",
  cloud: "#E5A98F",
  far: "#9D8A9C",
  farther: "#C3A098",
  mist: "#DDB18E",

  leafFar: "#7F8069",
  shadeFar: "#69636C",
  lightFar: "#CDA66C",
  leaf: "#697248",
  shade: "#424D43",
  light: "#C79C57",
  leafNear: "#3F5139",
  shadeNear: "#273632",
  lightNear: "#977E45",

  bark: "#A67E60",
  barkShade: "#503C3E",
  barkFar: "#887371",

  grassLit: "#DBB68A",
  grass: "#AF9B6C",
  grassShade: "#7C7C5A",
  grassDeep: "#56634B",
  path: "#DDBA8B",
  pathShade: "#A17D5C",
  shadow: "#554F6C",

  water: "#ABA9C1",
  waterDeep: "#6B7593",
  glint: "#FFE7BE",
  stone: "#BFA891",
  stoneShade: "#726062",
  moss: "#817F44",

  ink: "#2B2B2C",
  inkFar: "#6A5D64",
  rim: "#FFC683",
  sun: "#F7B27A",

  blossom: "#F0D0BE",
  bluebell: "#7A8FCF",
  bluebellShade: "#5063AA",
  primrose: "#EDD07E",
};

const night: Palette = {
  ...day,
  sky: "#152B38",
  skyLow: "#2F5257",
  cloud: "#2C4A54",
  far: "#28474D",
  farther: "#335559",
  mist: "#4A6E6B",

  leafFar: "#24443F",
  shadeFar: "#1C383A",
  lightFar: "#3F6358",
  leaf: "#2A4B3D",
  shade: "#183230",
  light: "#58754F",
  leafNear: "#1A3630",
  shadeNear: "#0F2424",
  lightNear: "#3C5A44",

  bark: "#586660",
  barkShade: "#1E2B2C",
  barkFar: "#334B4B",

  grassLit: "#5A715A",
  grass: "#435F50",
  grassShade: "#2D4A43",
  grassDeep: "#1C3735",
  path: "#6C7862",
  pathShade: "#3C5047",
  shadow: "#0E2326",

  water: "#3A5F64",
  waterDeep: "#17333A",
  glint: "#E9E3BF",
  stone: "#7B8074",
  stoneShade: "#33443F",
  moss: "#4F6B42",

  ink: "#0B1B1D",
  inkFar: "#17302F",
  rim: "#9DB9A8",
  sun: "#CFE0D2",
  lamp: "#FFC873",

  blossom: "#8D9586",
  fruit: "#6F463F",
  bluebell: "#6580C4",
  bluebellShade: "#3A5092",
  primrose: "#C9BE7E",
  primroseHeart: "#A5813B",
  poppy: "#96503F",
  poppyHeart: "#1D191C",
  heather: "#86628A",
  heatherShade: "#54405F",
};

export const PALETTES: Record<Phase, Palette> = { dawn, day, dusk, night };
