import { COURSE_DAYS } from "@clearing/content/course";
import { learnWords } from "@clearing/content/learn";
import { finishDay, patchMain } from "@clearing/core";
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

const { list } = learnWords;
const row = (id: string) =>
  screen.getByRole("button", { name: new RegExp(`^${COURSE_DAYS[id]!.title}`) });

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
});

it("puts the lesson about bringing less in second when things come in free", async () => {
  await store.commit([
    patchMain(store.getData(), "profile", { acquires: ["found"] }, Date.now()),
    ...finishDay(store.getData(), COURSE_DAYS["me-1"]!, {}, Date.now()),
  ]);
  await render(<LearnScreen />);
  const next = COURSE_DAYS["me-4"]!;
  expect(screen.getByText(learnWords.tomorrow.detail(next.title))).toBeTruthy();
  // The state of a lesson is heard as well as seen.
  expect(row("me-1").props.accessibilityLabel).toContain(list.status.done);
  expect(row("me-4").props.accessibilityLabel).toContain(list.status.tomorrow);
  expect(screen.queryByRole("button", { name: learnWords.start })).toBeNull();
});
