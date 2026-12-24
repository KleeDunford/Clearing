import { waitingWords as words } from "@clearing/content/pause";
import { View } from "react-native";
import { T, Written } from "@/components";

/** The note they wrote themselves for the day it comes up, in their own hand. */
export function YourNote({ text, lines }: { text: string; lines?: number }) {
  return (
    <View>
      <T as="small" tone="inkSoft">
        {words.yourNote}
      </T>
      <Written numberOfLines={lines}>{`“${text}”`}</Written>
    </View>
  );
}
