import { applyChanges, emptyData, profileOf } from "../data";
import { saveCard } from "../course";
import type { Lesson } from "../course";
import { hasVisitPage, saveVisitPage, visitKey, visitPage } from "./visit";

const NOW = new Date("2027-01-10T09:00:00").getTime();
const lesson: Lesson = {
  id: "supporter-1",
  audience: "supporter",
  number: 1,
  habit: null,
  cards: [
    {
      id: "supporter-1-c1",
      blocks: [
        { type: "write", id: "together", savesTo: "visit" },
        { type: "twoSides", id: "limits", savesTo: "visit" },
      ],
    },
  ],
};

test("what they write in the lessons is on the page, and the page can change it", () => {
  const answers = { together: "The crossword ", limits: ["Saturdays", "lend money"] };
  let data = applyChanges(emptyData(), saveCard(emptyData(), lesson, 0, answers, NOW));
  expect(visitPage(data)).toEqual({
    together: "The crossword",
    offer: "",
    glad: "Saturdays",
    cant: "lend money",
    putDown: "",
  });

  const page = { ...visitPage(data), together: "", offer: "alarms" };
  data = applyChanges(data, saveVisitPage(data, page, NOW));
  expect(visitPage(data)).toEqual(page);
  // The lesson shows it as it is now, and starting the page starts no lesson.
  expect(profileOf(data).answers[visitKey("together")]).toBe("");
  expect(Object.keys(data.course)).toEqual(["supporter-1"]);
});

test("a page with nothing on it to read says so, and other answers are left alone", () => {
  const empty = visitPage(emptyData());
  expect(hasVisitPage(empty)).toBe(false);
  expect(hasVisitPage({ ...empty, putDown: "none" })).toBe(false);
  expect(hasVisitPage({ ...empty, cant: "lend money" })).toBe(true);

  const profile = { ...profileOf(emptyData()), answers: { beliefs: ["memory"] } };
  const data = { ...emptyData(), profile: { main: profile } };
  const saved = applyChanges(data, saveVisitPage(data, { ...empty, offer: "fun" }, NOW));
  expect(profileOf(saved).answers.beliefs).toEqual(["memory"]);
});
