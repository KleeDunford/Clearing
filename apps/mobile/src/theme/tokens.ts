/**
 * Clearing's look: a personal notebook. Warm paper, green ink, serif headlines, fine ink lines.
 * Same family as Dashwood, with floors set for readers aged 40 to 75:
 * body text 18, nothing under 16, touch targets 48 or more, primary buttons 56, contrast 4.5:1.
 */
export const light = {
  page: "#F7F3E8",
  card: "#FDFBF6",
  /** A quieter panel on the page. */
  wash: "#EFEBDD",
  ink: "#213D2E",
  inkSoft: "#46594C",
  /** The quietest text allowed. Every text colour is 4.5:1 or more on every surface: see tokens.test.ts. */
  inkQuiet: "#58665C",
  /** Links, icons, and the line and tick of what is chosen. */
  brand: "#2F5439",
  /** The fill of what is chosen. */
  brandWash: "#E4E8DA",
  onBrand: "#FDFBF6",
  /** The one main button of a page, and nothing else. In the dark it is the only solid yellow. */
  main: "#2F5439",
  onMain: "#FDFBF6",
  line: "#D8D6C7",
  /** Borders that carry meaning (fields, unselected choices): 3:1 or more on every surface. */
  lineStrong: "#758272",
  gold: "#7C5D22",
  goldWash: "#F3E7C6",
  /** Problems and destructive actions. Never used for slips or for things that came in. */
  clay: "#9A3F31",
  clayWash: "#F4DFD8",
  water: "#366874",
  waterWash: "#DCE9E8",
  scrim: "rgba(11, 24, 21, 0.45)",
  shadow: "#0B1815",
};
export type Colors = typeof light;

export const dark: Colors = {
  page: "#142E29",
  card: "#1F3B33",
  wash: "#193530",
  ink: "#F4EFE0",
  inkSoft: "#C9D3C6",
  inkQuiet: "#AAB7AB",
  brand: "#BCD6A4",
  brandWash: "#2F4A3C",
  onBrand: "#1B332C",
  main: "#E9C46A",
  onMain: "#1B332C",
  line: "#35524A",
  lineStrong: "#8CA196",
  gold: "#E2B96A",
  goldWash: "#40452F",
  clay: "#F0A494",
  clayWash: "#4A3A34",
  water: "#9CCAD0",
  waterWash: "#24474A",
  scrim: "rgba(4, 12, 10, 0.6)",
  shadow: "#000000",
};

/** Paper things stay paper at night: cream with dark ink, turned down a little so they don't glare. */
export const paperAtNight: Colors = {
  ...light,
  page: "#E8E0CC",
  card: "#EFE8D7",
  wash: "#E6DEC9",
  brandWash: "#DDE1CC",
  goldWash: "#EBDDB6",
  clayWash: "#EED9D0",
  waterWash: "#D6E2DF",
  inkQuiet: "#4F5D53",
  gold: "#6F521B",
  line: "#CFC8B2",
  lineStrong: "#6D7A6A",
};

export const font = {
  serif: "Newsreader_500Medium",
  serifItalic: "Newsreader_400Regular_Italic",
  sans: "PlusJakartaSans_400Regular",
  sansMedium: "PlusJakartaSans_500Medium",
  sansBold: "PlusJakartaSans_700Bold",
} as const;

/** [size, line height]. Multiplied by the person's text-size setting. */
export const type = {
  display: { family: font.serif, size: 36, line: 42 },
  title: { family: font.serif, size: 29, line: 36 },
  heading: { family: font.serif, size: 23, line: 30 },
  body: { family: font.sans, size: 18, line: 28 },
  strong: { family: font.sansBold, size: 18, line: 26 },
  button: { family: font.sansBold, size: 18, line: 24 },
  small: { family: font.sans, size: 16, line: 24 },
  label: { family: font.sansBold, size: 16, line: 22 },
  number: { family: font.serif, size: 44, line: 50 },
  /** What somebody wrote. The lines are as far apart as the rules of a notebook. */
  written: { family: font.serifItalic, size: 23, line: 34 },
} as const;
export type TypeRole = keyof typeof type;

export const TEXT_SCALE = { normal: 1, large: 1.15, larger: 1.3 } as const;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
/**
 * The gaps between words and what belongs to them, the same on every page. `Screen`, `Flow`,
 * `Group` and `Sections` keep them, so a screen that uses those needs none of its own.
 */
export const gap = {
  /** A small line over a title. */
  overTitle: 4,
  /** A title and the words under it, or a label and its control. */
  under: 8,
  /** The words at the top and the first question; one question and the next. */
  group: 28,
  /** One section and the next. */
  section: 36,
} as const;
export const radius = { card: 20, field: 14, pill: 28 } as const;
export const size = {
  target: 48,
  button: 56,
  /** The sides of a page. */
  margin: 22,
  /** The widest line of reading. */
  page: 640,
  /** A page beside the menu, in one column or two. Lines of reading in it stop at `page`. */
  wide: 840,
  /** From `from.wide` on, buttons and controls stop growing here. */
  control: 360,
  /** The tabs down the left side. */
  side: 216,
} as const;
/** Where the layout changes: flows on a sheet and two columns, then the tabs down the left side. */
export const from = { wide: 700, desk: 1024 } as const;
/**
 * How tall a drawing is, by where it stands: usually, and where words are large or the screen is
 * small. It gets smaller there and never goes away: see useDrawing.
 */
export const drawing = {
  /** The picture of a lesson's card, or of an ending: <Plate>. */
  page: [190, 120],
  /** Over a question, or on a page with nothing in it yet. */
  spot: [112, 88],
  /** Beside the title of a card. */
  card: [72, 56],
  /** At the start of a row. */
  row: [56, 44],
} as const;
export const motion = { quick: 150, calm: 280 } as const;
