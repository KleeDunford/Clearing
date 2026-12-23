import { useRouter } from "expo-router";
import type { Href } from "expo-router";

/** Goes back to where the person came from, or to `home` when the page was opened from a link. */
export function useLeave(home: Href): () => void {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.replace(home));
}
