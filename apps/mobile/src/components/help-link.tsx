import { kitWords } from "@clearing/content/kit";
import { useRouter } from "expo-router";
import { Button } from "./button";

/** The way to Help, on every screen that asks about distress or danger. Always a quiet button. */
export function HelpLink({ label = kitWords.help }: { label?: string }) {
  const router = useRouter();
  return (
    <Button kind="quiet" icon="life-buoy" label={label} onPress={() => router.push("/help")} />
  );
}
