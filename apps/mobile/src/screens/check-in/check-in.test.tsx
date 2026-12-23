import { checkInWords } from "@clearing/content/check-in";
import { CHECK_IN_QUESTIONS, saveCheckIn } from "@clearing/core";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { commit, store } from "@/data";
import { CheckInScreen } from "./index";

const mockRouter = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true };
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => mockRouter,
}));
const mockNow = new Date("2027-06-19T20:00:00").getTime();
jest.mock("@/services/clock", () => ({
  ...jest.requireActual<object>("@/services/clock"),
  now: () => mockNow,
}));

const words = checkInWords;
const press = (label: string) => fireEvent.press(screen.getByText(label));
const answer = async (id: (typeof CHECK_IN_QUESTIONS)[number], value: 0 | 1 | 2 | 3 | 4) => {
  await press(words.questions[id].answers[value]);
  await press("Continue");
};

it("keeps the place of someone who stops, and saves all five answers at the end", async () => {
  await store.erase();
  const first = await render(<CheckInScreen />);
  await press(words.intro.button);
  await answer("space", 2);
  await answer("lettingGo", 1);
  await fireEvent.press(screen.getByLabelText("Close"));
  expect(mockRouter.back).toHaveBeenCalled();
  await first.unmount();
  expect(store.getData().checkIns).toEqual({});

  await render(<CheckInScreen />);
  await press(words.resume.carryOn);
  screen.getByText(words.questions.bringingIn.question);
  await answer("bringingIn", 0);
  await answer("distress", 4);
  await answer("life", 0);
  await fireEvent.changeText(screen.getByLabelText(words.note.label), " Ruth came. ");
  await press(words.note.button);

  expect(store.getData().checkIns["2027-06-19"]).toMatchObject({
    answers: { space: 2, lettingGo: 1, bringingIn: 0, distress: 4, life: 0 },
    note: "Ruth came.",
  });
  expect(store.getData().drafts).toEqual({});
  // One check says nothing about months, but it can say that today is heavy.
  screen.getByText(words.saved.first);
  screen.getByText(words.help.distress);
  await press(words.help.button);
  expect(mockRouter.push).toHaveBeenCalledWith("/help");
});

it("shows from the second check on what they said then and now, better or worse", async () => {
  await store.erase();
  const DAY = 86_400_000;
  const now = new Date("2027-06-19T19:00:00").getTime();
  const was = { space: 3, lettingGo: 2, bringingIn: 1, distress: 1, life: 2 } as const;
  await commit(saveCheckIn(store.getData(), { answers: was, note: "" }, now - 28 * DAY));
  const is = { ...was, space: 2, distress: 2 } as const;
  await commit(saveCheckIn(store.getData(), { answers: is, note: "" }, now));

  await render(<CheckInScreen />);
  screen.getByText(words.changed.title("May 22"));
  for (const said of [
    words.questions.space.answers[3],
    words.questions.space.answers[2],
    words.questions.distress.answers[1],
    words.questions.distress.answers[2],
  ])
    screen.getByText(said);
  screen.getByText(words.changed.kind);
  screen.getByText("Letting go, Bringing things in, Everyday life");
});
