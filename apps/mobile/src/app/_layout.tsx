import { profileOf } from "@clearing/core";
import { Newsreader_400Regular_Italic, Newsreader_500Medium } from "@expo-google-fonts/newsreader";
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { SaveProblem } from "@/components/save-problem";
import { store, useData, useStoreState } from "@/data";
import { startServices } from "@/services/start";
import { useTheme } from "@/theme";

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
        <SaveProblem />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Navigator() {
  const { color, isDark, calm } = useTheme();
  const started = profileOf(useData()).onrampDoneAt !== null;
  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: calm ? "fade" : "default",
          contentStyle: { backgroundColor: color.page },
        }}
      >
        <Stack.Protected guard={!started}>
          <Stack.Screen name="welcome" />
        </Stack.Protected>
        <Stack.Protected guard={started}>
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>
        {/* Reachable before the welcome is finished: help is never behind a step. */}
        <Stack.Screen name="help" />
      </Stack>
    </>
  );
}
