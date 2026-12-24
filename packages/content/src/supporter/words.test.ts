/** House rules for the words in supporter/, share/, settings/ and the supporter's course. */
import { COLLECTIONS, emptyData } from "@clearing/core";
import type { CollectionName } from "@clearing/core";
import { OWN_OFFER, visitPage } from "@clearing/core/share";
import type { CourseCard } from "../course/types";
import { SUPPORTER_DAYS } from "../course/supporter";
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
const all = words([SUPPORTER_DAYS, supporter, share, settings]);
const cards = SUPPORTER_DAYS.flatMap((d) => d.cards);

test("plain words: none of the ones the brief rules out", () => {
  const never =
    /\b(hoarders?|clutter\w*|junk|mess|messy|dirty|lazy|addict\w*|failures?|should|just|simply|only|journey|empower\w*|unlock your|glade|sessions?)\b|[!—]|\p{Extended_Pictographic}/iu;
  expect(all.length).toBeGreaterThan(300);
  expect(all.filter((s) => never.test(s))).toEqual([]);
});

test("the diagnosis is named once, in the lesson that explains it", () => {
  const naming = cards.filter((c) => words(c).some((s) => /hoarding/i.test(s)));
  expect(naming.map((c) => c.id)).toEqual(["supporter-1-c3"]);
  expect(words([supporter, share, settings]).filter((s) => /hoard/i.test(s))).toEqual([]);
});

test("the pages for a helper give no distance, number or age that the safety list doesn't", () => {
  const facts = (value: unknown) =>
    words(value).flatMap((s) => s.match(/\b\d+( feet| years)?\b/g) ?? []);
  for (const { id, ...told } of supporter.HOME_ITEMS) {
    const { bathroom, ...items } = safetyWords.items;
    const known = facts(id === "water" ? [items.water, bathroom] : items[id]);
    // 911 is on every page of Help.
    expect({ id, new: facts(told).filter((f) => f !== "911" && !known.includes(f)) }).toEqual({
      id,
      new: [],
    });
  }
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

  test("four days of 6 to 9 short cards, with ids that stay put", () => {
    expect(SUPPORTER_DAYS.map((d) => d.id)).toEqual([1, 2, 3, 4].map((n) => `supporter-${n}`));
    for (const day of SUPPORTER_DAYS) {
      expect(day.cards.length).toBeGreaterThanOrEqual(6);
      expect(day.cards.length).toBeLessThanOrEqual(9);
      expect(day.cards.map((c) => c.id)).toEqual(day.cards.map((_, i) => `${day.id}-c${i + 1}`));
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
      t.message("today"),
      t.message("yesterday"),
    ]),
    ...supporter.ENCOURAGEMENT.flatMap((group) => group.messages),
  ];
  const never = /\d|https?:|www\.|[[\]{}_<>]|clearing|look-back|sort session|maybe box|glade/i;
  expect(sent.filter((s) => never.test(s))).toEqual([]);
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
    glade: "The clearing",
    ledger: "seeds",
    visits: "visitors",
    drafts: "left halfway",
    settings: "Your settings",
  };
  expect(Object.keys(says).sort()).toEqual([...COLLECTIONS].sort());
  for (const text of [...Object.values(says), "Photos"]) expect(kept).toContain(text);
});

test("and says what is kept for someone who is here for another person", () => {
  const kept = settings.privacy.sections[0]?.supporter?.items?.join("\n") ?? "";
  for (const text of ["when you’re going", "what you wrote afterwards", "numbers you saved", "day"])
    expect(kept).toContain(text);
  expect(kept).toContain(supporter.fightWords.title);
  expect(kept).toContain(supporter.visitWords.title);
});

describe("the page for a visit", () => {
  const { visitLines } = supporter;
  const base = { ...visitPage(emptyData()), putDown: "everyTime" };
  const notHere = /not here about the house/;

  test("an offer about the house and “I’m not here about the house” never stand together", () => {
    for (const { value, house } of supporter.OFFERS) {
      const lines = visitLines({ ...base, offer: value, offerOwn: "I could wash the pans." });
      expect({ value, clash: !!house && notHere.test(lines.sayPutDown ?? "") }).toEqual({
        value,
        clash: false,
      });
      // The words they'd say are never left out for the offer itself.
      if (value !== OWN_OFFER) expect(lines.sayOffer).toBeTruthy();
    }
    expect(visitLines(base).sayPutDown).toMatch(notHere);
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
