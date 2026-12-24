import { wordsFor } from "@clearing/content/supporter";
import { livesTogether } from "@clearing/core/share";
import { useData } from "@/data";

/** The words of the helping part, for someone who visits or for someone who lives there. */
export const useTheirWords = () => wordsFor(livesTogether(useData()));
