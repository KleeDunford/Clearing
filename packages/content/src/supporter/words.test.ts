/** House rules for the words in supporter/, share/, settings/ and the supporter's course. */
import { COLLECTIONS, emptyData } from "@clearing/core";
import type { CollectionName } from "@clearing/core";
import { OWN, visitPage } from "@clearing/core/share";
import type { CourseCard } from "../course/types";
import { supporterDays } from "../course/supporter";
import * as settings from "../settings";
import * as share from "../share";
import { safetyWords } from "../safety";
import * as supporter from "../supporter";

/** Every string in a value. Functions are called with stand-in arguments; grammar aside, their words show. */
function words(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (typeof value === "function") return words(value("today", [1]));
  if (value && typeof value === "object") return Object.values(value).flatMap(words);
  return [];
}
/** Someone who visits, and someone who lives there: each reads one of the two. */
const READINGS = [false, true];
const all = words([READINGS.map(supporterDays), supporter, share, settings]);
const cards = READINGS.flatMap(supporterDays).flatMap((d) => d.cards);

test("plain words: none of the ones the brief rules out", () => {
  const never =
    /\b(hoarders?|clutter\w*|junk|mess|messy|dirty|lazy|addict\w*|failures?|should|just|simply|only|journey|empower\w*|unlock your|glade|sessions?)\b|[!—]|\p{Extended_Pictographic}/iu;
  expect(all.length).toBeGreaterThan(300);
  expect(all.filter((s) => never.test(s))).toEqual([]);
});

test("the diagnosis is named once, in the lesson that explains it", () => {
  const naming = cards.filter((c) => words(c).some((s) => /hoarding/i.test(s)));
  expect([...new Set(naming.map((c) => c.id))]).toEqual(["supporter-1-c3"]);
  expect(words([supporter, share, settings]).filter((s) => /hoard/i.test(s))).toEqual([]);
});

test("the pages for a helper give no distance, number or age that the safety list doesn't", () => {
  const facts = (value: unknown) =>
    words(value).flatMap((s) => s.match(/\b\d+( feet| years)?\b/g) ?? []);
  for (const { id, ...told } of READINGS.flatMap((t) => supporter.wordsFor(t).homeItems)) {
    const { bathroom, ...items } = safetyWords.items;
    const known = facts(id === "water" ? [items.water, bathroom] : items[id]);
    // 911 is on every page of Help.
    expect({ id, new: facts(told).filter((f) => f !== "911" && !known.includes(f)) }).toEqual({
      id,
      new: [],
    });
  }
});

test("someone who lives there reads nothing about visits, cars or going home", () => {
  const { homeItems, moments, messages, ...rest } = supporter.wordsFor(true);
  const theirs = words([supporterDays(true), homeItems, moments, messages, rest]);
  const visiting =
    /\bvisit(?!ing it)|the car\b|drove|go home|head home|way home|their home|at my place|stay over/i;
  // Grandchildren may visit, the question names both, and `savesTo` is not for reading.
  const fine = [/visit from the grandchildren/, /about (your )?visits/, /^visit$/];
  expect(theirs.filter((s) => visiting.test(s) && !fine.some((f) => f.test(s)))).toEqual([]);
});

test("and someone who visits nothing about a home they share", () => {
  const { homeItems, moments, messages, ...rest } = supporter.wordsFor(false);
  const theirs = words([supporterDays(false), homeItems, moments, messages, rest]);
  const sharing = /\bour (home|bed|money)|\bmy (half|side)\b|your landlord|sharing the home/i;
  expect(theirs.filter((s) => sharing.test(s))).toEqual([]);
});

describe("the supporter's course", () => {
  /** What a person reads at once: replies appear one at a time, after a choice. */
  const visible = (card: CourseCard) =>
    card.blocks.flatMap((b) => {
      if (b.type === "pick") return [b.question, ...b.options.map((o) => o.label)];
      if (b.type === "twoSides") return [b.left, b.right, b.help ?? ""];
      if (b.type === "write") return [b.label, b.help ?? ""];
      return words({ ...b, type: null });
    });
  const count = (texts: string[]) => texts.join(" ").split(/\s+/).filter(Boolean).length;

  test.each(READINGS)("four days of 6 to 9 short cards, with ids that stay put: %s", (together) => {
    const days = supporterDays(together);
    expect(days.map((d) => d.id)).toEqual([1, 2, 3, 4].map((n) => `supporter-${n}`));
    for (const day of days) {
      expect(day.cards.length).toBeGreaterThanOrEqual(6);
      expect(day.cards.length).toBeLessThanOrEqual(9);
      // One card is only for whoever lives there. The others keep their ids without it.
      const ids = Array.from({ length: 9 }, (_, i) => `${day.id}-c${i + 1}`);
      const left = ids.filter((id) => together || id !== "supporter-4-c4");
      expect(day.cards.map((c) => c.id)).toEqual(left.slice(0, day.cards.length));
      const blockIds = day.cards.flatMap((c) => c.blocks.flatMap((b) => ("id" in b ? b.id : [])));
      expect(new Set(blockIds).size).toBe(blockIds.length);
    }
    expect(cards.filter((c) => count(visible(c)) > 75).map((c) => c.id)).toEqual([]);
  });

  test("every card names its evidence, and quotes no numbers from it", () => {
    for (const card of cards) {
      expect(card.evidence?.length).toBeGreaterThan(0);
      for (const code of card.evidence ?? []) expect(code).toMatch(/^F([1-9]|1\d|20|24)$/);
    }
    expect(words(cards).filter((s) => /\d\s?%|percent|studies|Buried in/i.test(s))).toEqual([]);
  });

  test("an example is always introduced as invented", () => {
    const examples = cards.flatMap((c) => c.blocks.filter((b) => b.type === "example"));
    expect(examples.length).toBeGreaterThan(0);
    for (const e of examples) {
      expect(e.title).toMatch(/invented/);
      expect(e.text).toMatch(/someone like/i);
    }
  });
});

test("messages that get sent hold no numbers, links, blanks to fill, or words from the app", () => {
  const sent = [
    ...Object.values(share.CLEARED_MESSAGES),
    ...Object.values(share.SHARE_TEMPLATES).flatMap((t) => [
      ...(["morning", "evening", "night"] as const).map((now) => t.message("today", now)),
      t.message("yesterday"),
    ]),
    ...READINGS.flatMap((t) => supporter.wordsFor(t).messages).flatMap((group) => group.messages),
  ];
  const never = /\d|https?:|www\.|[[\]{}_<>]|clearing|look-back|sort session|maybe box|glade/i;
  expect(sent.filter((s) => never.test(s))).toEqual([]);
});

test("until somebody else can get Clearing, nobody is told to look for it", () => {
  const { app, ...showing } = supporter.showingWords;
  expect(supporter.CLEARING_ADDRESS).toBe("");
  expect(supporter.supporterToday.showing.title).toBe(showing.title);
  expect(app.message("the address")).toContain("the address");
  // The page the other person reads names no app, and says nothing about them or whoever shows it.
  expect(
    words(showing.page).filter((s) => /clearing|\bapp\b|\b(I|my|we|our|notes?)\b/i.test(s)),
  ).toEqual([]);
});

test("reminders give nothing away on a lock screen, and fit on one", () => {
  const { evening, daytime, actions } = settings.notifications;
  const lines = [...evening, ...daytime, ...Object.values(actions)];
  const telling =
    /\bthings?\b|stuff|sort|let(ting)? go|tidy|clean|\bclear|room|home|bag|box|donat|throw|keep|bought|buy|shop|miss|forg[eo]t|still|haven’t|waiting/i;
  expect(lines.filter((s) => telling.test(s))).toEqual([]);
  expect(lines.filter((s) => s.length > 60)).toEqual([]);
  expect(evening.length).toBeGreaterThanOrEqual(8);
});

test("the privacy page names everything the app stores", () => {
  const kept = settings.privacy.sections[0]?.items?.join("\n") ?? "";
  /** The words that cover each kind of record. A new kind needs a line here and on the page. */
  const says: Record<CollectionName, string> = {
    profile: "What you said when you started",
    course: "your answers in the lessons",
    reflections: "look-backs",
    pauses: "tempted you",
    sorts: "sorting",
    maybeBoxes: "Maybe boxes",
    rooms: "Your rooms",
    roomRatings: "how well you can use them",
    safety: "safety list",
    checkIns: "monthly checks",
    memories: "memories",
    ownWords: "your own words",
    thankYous: "thank you notes",
    glade: "The woods",
    ledger: "what you have to give",
    visits: "who came by",
    drafts: "left halfway",
    settings: "Your settings",
  };
  expect(Object.keys(says).sort()).toEqual([...COLLECTIONS].sort());
  for (const text of [...Object.values(says), "Photos"]) expect(kept).toContain(text);
});

test("and says what is kept for someone who is here for another person", () => {
  const kept = settings.privacy.sections[0]?.supporter?.items?.join("\n") ?? "";
  for (const text of [
    "when you’re going",
    "what you agreed",
    "what you wrote afterwards",
    "numbers you saved",
    "day",
    "look-backs",
  ])
    expect(kept).toContain(text);
  expect(kept).toContain(supporter.fightWords.title);
  expect(kept).toContain(supporter.wordsFor(false).visit.title);
  expect(kept).toContain(supporter.wordsFor(true).visit.title);
});

describe("the page for a visit, or a week", () => {
  const { choicesFor, visitLines } = supporter;
  const base = { ...visitPage(emptyData()), putDown: "everyTime" };
  const leaveItOut = /not here about the house|leave the house out/;

  test.each(READINGS)(
    "an offer about the house never stands with words that leave the house out: %s",
    (together) => {
      for (const { value, house } of choicesFor(supporter.OFFERS, together)) {
        const page = { ...base, offer: value, offerOwn: "I could wash the pans." };
        const lines = visitLines(page, together);
        expect({ value, clash: !!house && leaveItOut.test(lines.sayPutDown ?? "") }).toEqual({
          value,
          clash: false,
        });
        // The words they'd say are never left out for the offer itself.
        if (value !== OWN) expect(lines.sayOffer).toBeTruthy();
      }
      expect(visitLines(base, together).sayPutDown).toMatch(leaveItOut);
    },
  );

  test("a no is the end of it, except about fire and the way out: that is asked again", () => {
    for (const together of READINGS) {
      const { moments, homeItems } = supporter.wordsFor(together);
      const goodbye = moments.find(({ id }) => id === "no")!.pairs[0]!.say;
      const safety = words(homeItems).join(" ");
      for (const { value } of choicesFor(supporter.OFFERS, together)) {
        const { sayNo } = visitLines({ ...base, offer: value }, together);
        const danger = ["stove", "path", "alarms"].includes(value);
        expect({ value, end: sayNo === goodbye }).toEqual({ value, end: !danger });
        // The words are the ones of the safety list, where it has them.
        if (value === "stove" || value === "path") expect(safety).toContain(sayNo);
      }
    }
  });

  test("both readings have the same choices, so an answer can be read in either", () => {
    for (const list of [supporter.OFFERS, supporter.PUT_DOWN]) {
      const [visiting, together] = READINGS.map((t) => choicesFor(list, t).map((c) => c.value));
      expect(visiting).toEqual(together);
    }
  });

  test("something in their own words is on the page as they wrote it", () => {
    const own = { ...base, putDown: OWN, putDownOwn: "Talk about the garage" };
    expect(visitLines(own, false)).toMatchObject({
      putDown: "Talk about the garage",
      sayPutDown: undefined,
    });
    expect(visitLines({ ...base, putDown: "none" }, true).putDown).toBe("");
  });
});

test("times and days read the way people say them", () => {
  const { clockLabel, daysLabel, reminders } = settings;
  expect(["00:05", "09:30", "12:00", "20:00"].map(clockLabel)).toEqual([
    "12:05 AM",
    "9:30 AM",
    "12:00 PM",
    "8:00 PM",
  ]);
  expect([[], [3], [6, 0], [5, 1], [1, 3, 5], [5, 4, 3, 2, 1]].map(daysLabel)).toEqual([
    "No days picked",
    "Wednesdays",
    "Weekends",
    "Monday and Friday",
    "Mon, Wed and Fri",
    "Weekdays",
  ]);
  expect(reminders.summary("20:00", [0, 1, 2, 3, 4, 5, 6])).toBe("8:00 PM, every day");
  expect(reminders.summary("10:00", [6])).toBe("10:00 AM, Saturdays");
  expect(reminders.summary("10:00", [1, 3, 5])).toBe("10:00 AM, Mon, Wed and Fri");
  const { suggestion } = reminders.nudge;
  expect(suggestion(6, "morning")).toContain("on Saturdays and in the morning.");
  expect(suggestion(0, null)).toContain("most on Sundays.");
  expect(suggestion(null, "midday")).toContain("most around midday.");
});
