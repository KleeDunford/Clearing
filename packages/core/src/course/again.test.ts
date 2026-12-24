import { applyChanges, emptyData, patchMain, put } from "../data";
import { newPauseDraft, savePause } from "../pause";
import { blankDay } from "../reflect";
import { addDays } from "../time";
import type { CourseProgress, Data } from "../types";
import { cardsFor, finishDay, minutesLeft, pageAgain, saveCard } from ".";
import type { Lesson, LessonCard } from ".";

const at = (iso: string) => new Date(iso).getTime();
const page = (id: string, more: Partial<LessonCard> = {}): LessonCard => ({
  id,
  blocks: [],
  ...more,
});
const lesson = (number: number, cards: LessonCard[]): Lesson => ({
  id: `me-${number}`,
  audience: "me",
  number,
  habit: null,
  cards,
});
const write = (id: string, savesTo?: string) => ({ blocks: [{ type: "write", id, savesTo }] });

describe("pages that speak to an answer", () => {
  const day = {
    minutes: 6,
    cards: [
      page("ask"),
      page("buy", { needs: { id: "how", value: "bought" } }),
      page("free", { needs: { id: "how", value: "free" } }),
      page("gift", { needs: { id: "how", value: "gift" } }),
      page("back", { needs: { id: "sides" } }),
      page("end"),
    ],
  };
  const ids = (answers: CourseProgress["answers"]) => cardsFor(day, answers).map((c) => c.id);

  test("are there for the first two things they picked, and for nobody else", () => {
    expect(ids({})).toEqual(["ask", "end"]);
    expect(ids({ how: ["bought"] })).toEqual(["ask", "buy", "end"]);
    expect(ids({ how: ["gift", "bought", "free"] })).toEqual(["ask", "buy", "gift", "end"]);
    // Of two sides it is the second that is given back.
    expect(ids({ sides: ["Room to cook", " "] })).toEqual(["ask", "end"]);
    expect(ids({ sides: ["", "I\u2019m tired"] })).toEqual(["ask", "back", "end"]);
  });

  test("count for how long it still takes, which is never nothing", () => {
    expect([0, 1, 5].map((at) => minutesLeft(day, {}, at))).toEqual([6, 3, 3]);
    expect([0, 1, 5].map((at) => minutesLeft(day, { how: ["free"] }, at))).toEqual([6, 4, 2]);
    expect(minutesLeft({ ...day, minutes: 1 }, {}, 5)).toBe(1);
  });
});

describe("one page a week, once the lessons are read", () => {
  const days = [
    lesson(1, [page("1a", write("lost")), page("1b", { goesWith: "tempted" })]),
    lesson(2, [
      page("2a", write("why", "profile.why")),
      page("2b", { goesWith: "tempted" }),
      page("2c", { goesWith: "away" }),
      page("2d", { goesWith: "cameIn" }),
      page("2e", { goesWith: "quiet" }),
      page("2f", { goesWith: "quiet" }),
    ]),
  ];
  const read = (answers: CourseProgress["answers"][] = [{}, {}]) =>
    days.reduce(
      (d, day, i) => applyChanges(d, finishDay(d, day, answers[i]!, at("2027-01-04T09:00:00"))),
      emptyData(),
    );
  const mondays = Array.from({ length: 12 }, (_, i) => addDays("2027-01-11", i * 7));
  const shown = (d: Data, from = mondays) =>
    from.map((date) => {
      const it = pageAgain(d, days, date);
      return it?.wrote?.text ?? it?.card.id;
    });
  const wrote = read([{ lost: "My keys" }, { why: "Supper with Dot" }]);

  test("is never the same twice in a row, whatever they wrote or did", () => {
    for (const d of [read(), wrote, read([{ lost: "My keys" }, {}])]) {
      const weeks = shown(d);
      expect(weeks).not.toContain(undefined);
      weeks.slice(1).forEach((it, i) => expect(it).not.toBe(weeks[i]));
    }
  });

  test("gives back their own lines one week, and goes with the week before in the other", () => {
    // Nothing was written in these weeks: they were away.
    expect(shown(wrote).slice(0, 5)).toEqual(["2c", "My keys", "2c", "Supper with Dot", "2c"]);
    const now = at("2027-01-19T09:00:00");
    const draft = { ...newPauseDraft(now, "p"), outcome: "left" as const };
    const tempted = applyChanges(wrote, savePause(wrote, draft, now));
    expect(["1b", "2b"]).toContain(shown(tempted, ["2027-01-25"])[0]);
    const day = { ...blankDay("2027-01-20"), createdAt: now, updatedAt: now };
    const lamp = { id: "l", what: "Lamp", route: "free" as const, pauseId: null };
    const cameIn = applyChanges(wrote, [put("reflections", { ...day, cameIn: [lamp] })]);
    expect(shown(cameIn, ["2027-01-25"])).toEqual(["2d"]);
  });

  test("stays all week, and leaves out what they have changed or never read", () => {
    const week = Array.from({ length: 7 }, (_, i) => addDays("2027-01-18", i));
    expect(new Set(shown(wrote, week)).size).toBe(1);
    const changed = applyChanges(wrote, [patchMain(wrote, "profile", { why: "To paint" }, 99)]);
    expect(shown(changed)).not.toContain("Supper with Dot");
    expect(pageAgain(emptyData(), days, "2027-01-11")).toBeNull();
    const begun = applyChanges(emptyData(), saveCard(emptyData(), days[0]!, 1, { lost: "x" }, 1));
    expect(pageAgain(begun, days, "2027-01-11")).toBeNull();
  });
});
