import { shareIdeas } from "@clearing/core/share";
import { share, SHARE_TEMPLATES } from "@clearing/content/share";
import { useRouter } from "expo-router";
import { Screen } from "@/components";
import { Line, Lines } from "@/components/lines";
import { useData, useToday } from "@/data";
import { OWN } from "./messages";
import { useUnsent } from "./unsent";

/** For the person themselves: what they might want to tell someone. True things come first. */
export function Updates() {
  const router = useRouter();
  const ideas = shareIdeas(useData(), useToday());
  const write = (say: string) => router.push({ pathname: "/share", params: { say } });
  const { label, happened, own } = share.pick;
  useUnsent();
  return (
    <Screen title={share.title} lede={share.lede} back>
      <Lines label={label}>
        {ideas.map((idea) => (
          <Line
            key={idea.id}
            title={SHARE_TEMPLATES[idea.id].title}
            detail={idea.happened ? happened(idea.day) : undefined}
            onPress={() => write(idea.id)}
          />
        ))}
        <Line title={own.title} detail={own.detail} onPress={() => write(OWN)} />
      </Lines>
    </Screen>
  );
}
