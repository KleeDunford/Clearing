import { useRouter } from "expo-router";
import type { Href } from "expo-router";

const TABS = ["/", "/learn", "/rooms", "/patterns", "/glade"];

/**
 * Opens a page of the app by its address, from anywhere. The tabs are always at the bottom of the
 * stack, so going to one of them goes back down to it. Pushed, it would be a second set of tabs
 * over the first.
 */
export function useOpen(): (route: string) => void {
  const router = useRouter();
  return (route) =>
    TABS.includes(route) ? router.dismissTo(route as Href) : router.push(route as Href);
}
