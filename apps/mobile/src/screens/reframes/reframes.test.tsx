import { beliefLabels, reframeWords } from "@clearing/content/reframes";
import { ownReframes } from "@clearing/core";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { store } from "@/data";
import { ReframesScreen } from "./index";

const mockRouter = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true };
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("expo-router", () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({}),
  useFocusEffect: (effect: () => void) => jest.requireActual("react").useEffect(effect, [effect]),
}));

const press = (label: string) => fireEvent.press(screen.getByText(label));

it("keeps a thought in their own words, and shows it first the next time", async () => {
  await store.erase();
  const first = await render(<ReframesScreen />);
  await press(beliefLabels.memory.label);
  await press(reframeWords.helps);
  await fireEvent.changeText(
    screen.getByLabelText(reframeWords.helped.ownLabel),
    "I still have the day",
  );
  await press(reframeWords.save);
  screen.getByText(reframeWords.saved);
  // Done never saves the same words twice.
  await press(reframeWords.helped.done);
  expect(ownReframes(store.getData())).toMatchObject([
    { text: "I still have the day", belief: "memory" },
  ]);
  expect(mockRouter.back).toHaveBeenCalled();
  await first.unmount();

  await render(<ReframesScreen />);
  await press(beliefLabels.memory.label);
  screen.getByText("“I still have the day”");
});
