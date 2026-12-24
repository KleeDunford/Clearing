import { useRouter } from "expo-router";
import { pageOf } from "./parts";
import type { Part } from "./parts";

/** Back to where they came from, or to this part of the notebook when the page was opened by a link. */
export function useLeave(part: Part) {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.replace(pageOf(part)));
}
