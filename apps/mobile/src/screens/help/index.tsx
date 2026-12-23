import { useLocalSearchParams } from "expo-router";
import { HelpHome } from "./home";
import { HelpPageScreen } from "./page";
import { useHelpPages } from "./pages";

/** /help, or one page of it: /help?need=talk, home, housing, person, family, animals, elsewhere… */
export function HelpScreen() {
  const { need } = useLocalSearchParams<{ need?: string }>();
  const pages = useHelpPages();
  const page = pages.page(need);
  return page ? <HelpPageScreen page={page} pages={pages} /> : <HelpHome pages={pages} />;
}
