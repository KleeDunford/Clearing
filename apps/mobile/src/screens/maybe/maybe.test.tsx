import { createMaybeBox, list, maybeLookAt, revisitMaybeBox } from "@clearing/core";
import { kitWords } from "@clearing/content/kit";
import { maybeWords } from "@clearing/content/maybe";
import { flowWords, pauseWords } from "@clearing/content/pause";
import { leavingWords, sortWords } from "@clearing/content/sort";
import { today as todayWords } from "@clearing/content/today";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { store } from "@/data";
import { MaybeBoxesScreen } from "./index";
import { MaybeRevisitScreen } from "./revisit";

const mockRouter = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true };
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => mockRouter,
}));
const DAY = 86_400_000;
let mockNow = 0;
jest.mock("@/services/clock", () => ({
  ...jest.requireActual<object>("@/services/clock"),
  now: () => mockNow,
}));

const press = (label: string) => fireEvent.press(screen.getByText(label));

beforeEach(async () => {
  jest.clearAllMocks();
  mockNow = new Date("2027-01-05T10:00:00").getTime();
  await store.erase();
  const cables = { id: "cables", label: "Spare cables", where: "", revisitOn: "2027-02-04" };
  await store.commit(createMaybeBox(store.getData(), { ...cables, sortId: null }, mockNow));
});

it("asks what they needed on the day, and says back what they found out", async () => {
  mockNow += 30 * DAY;
  await render(<MaybeRevisitScreen id="cables" />);
  await press(kitWords.next);
  screen.getByText(maybeWords.revisit.missing);
  await press("No, nothing");
  await press(kitWords.next);
  await press("Let it go");
  await press(kitWords.next);
  // It goes the same way as a let-go pile: how, and when.
  await press(sortWords.plan.next);
  screen.getByText(sortWords.plan.missing);
  await press("Donate it");
  await press(sortWords.plan.tomorrow);
  await press(sortWords.plan.next);
  screen.getByText(/You went 30 days without needing it/);
  screen.getByText("The box: to donate, tomorrow.");
  expect(store.getData().maybeBoxes.cables).toMatchObject({
    neededAnything: false,
    outcome: "letGo",
    revisitedAt: mockNow,
    letGoPlan: { way: "donate", when: "2027-02-05", done: false },
  });

  // A slip of the finger: going back and answering again leaves no trace of the first answer.
  for (let i = 0; i < 3; i++) await fireEvent.press(screen.getByLabelText("Back"));
  await press("Yes, I did");
  await press(kitWords.next);
  await press("Wait a while longer");
  await press(kitWords.next);
  expect(store.getData().maybeBoxes.cables).toMatchObject({
    neededAnything: true,
    outcome: "waitMore",
  });
  expect(store.getData().maybeBoxes.cables!.letGoPlan ?? null).toBeNull();
  await fireEvent.press(screen.getByLabelText("Back"));
  await fireEvent.press(screen.getByLabelText("Back"));
  await press("No, nothing");
  await press(kitWords.next);
  await press("Take it out and keep it");
  await press(kitWords.next);
  // What they keep is out of it. What happens to the rest is asked too.
  screen.getByText(maybeWords.revisit.restLabel);
  await press("Nothing is left in it");
  await press(kitWords.next);
  expect(store.getData().maybeBoxes.cables).toMatchObject({
    neededAnything: false,
    outcome: "keptSome",
    revisitOn: "2027-02-04",
  });
});

it("puts a box off until tomorrow, and it is waiting until then", async () => {
  mockNow += 30 * DAY;
  const first = await render(<MaybeRevisitScreen id="cables" />);
  await press(maybeWords.revisit.notToday);
  expect(mockRouter.back).toHaveBeenCalledTimes(1);
  await first.unmount();

  const all = await render(<MaybeBoxesScreen />);
  screen.getByText(maybeWords.waitingTitle);
  screen.getByText("Comes up tomorrow");
  expect(screen.queryByText(maybeWords.dueTitle)).toBeNull();
  await all.unmount();

  mockNow += DAY;
  await render(<MaybeRevisitScreen id="cables" />);
  screen.getByText(maybeWords.revisit.neededLabel);
});

it("can be given another day on its own page too, with the answers it has on Today", async () => {
  mockNow += 30 * DAY;
  await render(<MaybeRevisitScreen id="cables" />);
  screen.getByText(todayWords.maybe.no);
  screen.getByText(todayWords.maybe.yes);
  screen.getByText(todayWords.maybe.notToday);
  const { revisitOn } = store.getData().maybeBoxes.cables!;
  await press(todayWords.waiting.another);
  await press(pauseWords.choice.save);
  expect(store.getData().maybeBoxes.cables!.revisitOn > revisitOn).toBe(true);
  expect(mockRouter.back).toHaveBeenCalledTimes(1);
});

it("has a box that is still at home on its way out, until they say it left or stays", async () => {
  mockNow += 30 * DAY;
  await store.commit(
    revisitMaybeBox(
      store.getData(),
      "cables",
      { needed: false, next: "letGo", plan: { way: "donate", when: "2027-02-05" } },
      mockNow,
    ),
  );
  const all = await render(<MaybeBoxesScreen />);
  screen.getByText(maybeWords.leavingTitle);
  screen.getByText("To donate, tomorrow");
  await all.unmount();

  const box = () => store.getData().maybeBoxes.cables!;
  await render(<MaybeRevisitScreen id="cables" />);
  const { gone, keep, notToday } = leavingWords.answers(false);
  // Its day hasn't come, so there is nothing to put off.
  expect(screen.queryByText(notToday)).toBeNull();
  await press(gone);
  screen.getByText(leavingWords.said.gone("2027-02-04", "2027-02-04"));
  expect(box().letGoPlan).toMatchObject({ done: true, leftOn: "2027-02-04" });
  await press(todayWords.undo);
  expect(box().letGoPlan).toMatchObject({ done: false });
  await press(keep);
  expect(box()).toMatchObject({ outcome: "keptSome", letGoPlan: null });
  screen.getByText(maybeWords.outcome.keptSome);
});

it("keeps some, lets the rest go, and says which day that left", async () => {
  mockNow += 30 * DAY;
  const first = await render(<MaybeRevisitScreen id="cables" />);
  await press("Yes, I did");
  await press(kitWords.next);
  await press("Take it out and keep it");
  await press(kitWords.next);
  await press("It can go");
  await press(kitWords.next);
  await press("Send it back, or take it to the store");
  await press(sortWords.plan.next);
  screen.getByText(maybeWords.outcome.keptSome);
  screen.getByText("The rest: back to the store, today.");
  const box = () => store.getData().maybeBoxes.cables!;
  expect(box()).toMatchObject({ outcome: "letGo", tookOut: true, neededAnything: true });
  await first.unmount();

  // Two days on, it can have left on any of three.
  mockNow += 2 * DAY;
  await render(<MaybeRevisitScreen id="cables" />);
  await press(leavingWords.answers(false).gone);
  screen.getByText(leavingWords.whichDay.title);
  await press(leavingWords.whichDay.yesterday);
  screen.getByText(leavingWords.said.gone("2027-02-05", "2027-02-06"));
  expect(box().letGoPlan).toMatchObject({ done: true, leftOn: "2027-02-05" });
});

it("lets a waiting box be changed or taken out, and asks nothing before its day", async () => {
  await render(<MaybeRevisitScreen id="cables" />);
  expect(screen.queryByText(maybeWords.revisit.neededLabel)).toBeNull();
  await press(maybeWords.change);
  await fireEvent.changeText(screen.getByLabelText(maybeWords.form.labelLabel), "Old cables");
  await press(maybeWords.form.save);
  expect(list(store.getData(), "maybeBoxes")).toMatchObject([
    { label: "Old cables", revisitOn: "2027-02-04" },
  ]);

  await press(maybeWords.remove);
  await press(maybeWords.confirmRemove.yes);
  expect(store.getData().maybeBoxes).toEqual({});
  expect(mockRouter.back).toHaveBeenCalled();
});

it("keeps every answer and word of a look that was not finished, and asks before closing", async () => {
  mockNow += 30 * DAY;
  const { revisit } = maybeWords;
  const first = await render(<MaybeRevisitScreen id="cables" />);
  await press("Yes, I did");
  await press(kitWords.next);
  // An answer is there at once, for whoever closes the tab right after it.
  await press("Let it go");
  expect(maybeLookAt(store.getData(), "cables")).toMatchObject({ needed: true, next: "letGo" });
  await fireEvent.changeText(screen.getByLabelText(revisit.noteLabel), "The long one");
  await first.unmount();
  expect(store.getData().maybeBoxes.cables).toMatchObject({ outcome: null, note: "" });

  // The same step, and the same words.
  const second = await render(<MaybeRevisitScreen id="cables" />);
  expect(screen.getByLabelText(revisit.noteLabel).props.value).toBe("The long one");
  await fireEvent.press(screen.getByLabelText(kitWords.close));
  await press(flowWords.close.keep);
  expect(mockRouter.back).toHaveBeenCalledTimes(1);
  await second.unmount();

  const third = await render(<MaybeRevisitScreen id="cables" />);
  await fireEvent.press(screen.getByLabelText(kitWords.close));
  await press(flowWords.close.leave);
  await third.unmount();
  expect(store.getData().drafts).toEqual({});
  await render(<MaybeRevisitScreen id="cables" />);
  screen.getByText(revisit.neededLabel);
});
