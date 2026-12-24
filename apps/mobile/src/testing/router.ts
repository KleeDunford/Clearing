import { createContext, useContext, useEffect } from "react";

/**
 * Stands in for expo-router in a screen's test. Spread it, then replace what the test looks at:
 *
 *   jest.mock("expo-router", () => ({
 *     ...jest.requireActual<object>("@/testing/router"),
 *     useRouter: () => mockRouter,
 *   }));
 */
export const useRouter = () => ({ canGoBack: () => true, back() {}, push() {}, replace() {} });
export const useNavigation = () => navigation;
export const useLocalSearchParams = () => ({});
export const useIsFocused = () => useContext(InFront);
export const useFocusEffect = (effect: () => void) => useEffect(effect, [effect]);
export const Stack = { Screen: () => null };
export const Redirect = (_: { href: string }) => null;

/** For a test with one page behind another: false round the one behind. */
export const InFront = createContext(true);

const navigation = { setOptions() {}, addListener: () => () => {} };
