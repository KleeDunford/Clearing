import { useLocalSearchParams } from "expo-router";
import { HelpHome } from "./home";
import { HelpPageScreen } from "./page";
import { isPage } from "./pages";

/** /help, or one page of it: /help?need=home, housing, person, family, animals or elsewhere. */
export function HelpScreen() {
  const { need } = useLocalSearchParams<{ need?: string }>();
  return isPage(need) ? <HelpPageScreen id={need} /> : <HelpHome />;
}
