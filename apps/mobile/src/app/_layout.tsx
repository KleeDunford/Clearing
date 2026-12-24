import { kitWords } from "@clearing/content/kit";
// One file each: the packages' index would put all their weights in the web build.
import { Newsreader_400Regular_Italic } from "@expo-google-fonts/newsreader/400Regular_Italic";
import { Newsreader_500Medium } from "@expo-google-fonts/newsreader/500Medium";
import { PlusJakartaSans_400Regular } from "@expo-google-fonts/plus-jakarta-sans/400Regular";
import { PlusJakartaSans_500Medium } from "@expo-google-fonts/plus-jakarta-sans/500Medium";
import { PlusJakartaSans_700Bold } from "@expo-google-fonts/plus-jakarta-sans/700Bold";
import { useFonts } from "expo-font";
import { Stack, usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Announcer } from "@/components/announce";
import { setRing } from "@/components/focus";
import { Page } from "@/components/page";
import { SaveProblem } from "@/components/save-problem";
import { useChanged } from "@/components/steady";
import { store, useStoreState } from "@/data";
import { CloseDays } from "@/screens/reflect/close-days";
import { startServices } from "@/services/start";
import { useTheme } from "@/theme";
import { paintBehind } from "@/theme/behind";

export { ErrorScreen as ErrorBoundary } from "@/components/error-screen";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsReady, fontError] = useFonts({
    Newsreader_400Regular_Italic,
    Newsreader_500Medium,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_700Bold,
  });
  const { ready } = useStoreState();
  const shown = ready && (fontsReady || !!fontError);

  useEffect(() => {
    void store.load().then(startServices);
  }, []);
  useEffect(() => {
    if (shown) void SplashScreen.hideAsync();
  }, [shown]);

  if (!shown) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Navigator />
        <CloseDays />
        <SaveProblem />
        <Announcer />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Titles that can be the person's own: what they call a room or a box, a thought they wrote. */
const NAMES: Record<string, string> = {
  "room/[id]": kitWords.pages.room,
  "maybe/[id]": kitWords.pages.maybe,
  "reframes/index": kitWords.pages.thought,
};

function Navigator() {
  const { color, isDark, calm } = useTheme();
  // The second half of a double tap must not press something on the page that just came up.
  useChanged(usePathname());
  useEffect(() => setRing(color.gold), [color]);
  useEffect(() => paintBehind(color, isDark), [color, isDark]);
  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack
        // The tabs are pages of their own: see (tabs)/_layout.
        screenLayout={({ route, children }) =>
          route.name === "(tabs)" ? children : <Page name={NAMES[route.name]}>{children}</Page>
        }
        screenOptions={{
          headerShown: false,
          animation: calm ? "fade" : "default",
          contentStyle: { backgroundColor: color.page },
        }}
      />
    </>
  );
}
