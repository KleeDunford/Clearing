import { COURSE_DAYS, ME_DAYS } from "@clearing/content/course";
import { learnWords } from "@clearing/content/learn";
import { blankDay, finishDay, patchMain, put, settingsOf } from "@clearing/core";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { store } from "@/data";
import { LearnScreen } from "./index";

const mockRouter = { navigate: jest.fn(), canGoBack: () => true };
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => mockRouter,
}));
jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

const { read } = learnWords;
const named = (id: string) => ({ name: new RegExp(`^${COURSE_DAYS[id]!.title}`) });
const row = (id: string) => screen.getByRole("button", named(id));
const noRow = (id: string) => expect(screen.queryByRole("button", named(id))).toBeNull();

beforeEach(async () => {
  jest.clearAllMocks();
  await store.erase();
});

it("suggests one lesson, says why, and opens any other", async () => {
  await render(<LearnScreen />);
  expect(screen.getByText(learnWords.why({ kind: "first" }))).toBeTruthy();
  expect(screen.getByRole("button", { name: learnWords.start })).toBeTruthy();
  await fireEvent.press(row("me-9"));
  expect(mockRouter.navigate).toHaveBeenCalledWith("/course/me-9");
  // It is on the card, so it isn't in the list as well. That it was put forward is noted.
  noRow("me-1");
  expect(settingsOf(store.getData()).lessonsShown?.["me-1"]?.days).toBe(1);
});

it("puts the lesson about bringing less in second when things come in free", async () => {
  await store.commit([
    patchMain(store.getData(), "profile", { acquires: ["found"] }, Date.now()),
    ...finishDay(store.getData(), COURSE_DAYS["me-1"]!, {}, Date.now()),
  ]);
  await render(<LearnScreen />);
  const next = COURSE_DAYS["me-4"]!;
  expect(screen.getByText(learnWords.tomorrow.detail(next.title))).toBeTruthy();
  expect(screen.queryByRole("button", { name: learnWords.start })).toBeNull();
  expect(row("me-4")).toBeTruthy();

  // What they have read is folded away, and is heard as read once it is open.
  noRow("me-1");
  await fireEvent.press(screen.getByText(read.label(1)));
  expect(row("me-1").props.accessibilityLabel).toContain(read.done);
});

it("counts looking back as known after three evenings, and doesn't ask for that lesson", async () => {
  for (const id of ["2027-01-01", "2027-01-02", "2027-01-03"])
    await store.commit([
      put("reflections", { ...blankDay(id), createdAt: Date.now(), updatedAt: Date.now() }),
    ]);
  const { unmount } = await render(<LearnScreen />);
  expect(screen.getByRole("button", { name: learnWords.start })).toBeTruthy();
  expect(row("me-1").props.accessibilityLabel).toContain(learnWords.list.known);

  await unmount();
  // With the others read there is nothing left to put forward, and it isn't called all ten.
  for (const day of ME_DAYS.slice(1)) await store.commit(finishDay(store.getData(), day, {}, 1));
  await render(<LearnScreen />);
  expect(screen.getByText(learnWords.finished.title(null))).toBeTruthy();
  expect(row("me-1")).toBeTruthy();
});
