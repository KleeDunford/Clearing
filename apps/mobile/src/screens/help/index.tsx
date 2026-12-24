import { useLocalSearchParams } from "expo-router";
import { HelpHome } from "./home";
import { HelpPageScreen } from "./page";
import { useHelpPages } from "./pages";

/** /help, or one page of it: /help?need=talk, cleared, home, housing, person, animals, far… */
export function HelpScreen() {
  const { need } = useLocalSearchParams<{ need?: string }>();
  const pages = useHelpPages();
  const page = pages.page(need);
  return page ? (
    <HelpPageScreen need={need} page={page} pages={pages} />
  ) : (
    <HelpHome pages={pages} />
  );
}
