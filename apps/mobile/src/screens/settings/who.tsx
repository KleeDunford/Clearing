import { settings as words } from "@clearing/content/settings";
import { profileOf, settingsOf } from "@clearing/core";
import type { Audience } from "@clearing/core";
import { changePart, sayLiveTogether } from "@clearing/core/share";
import { useRouter } from "expo-router";
import { Chips, Line, Lines, Screen, Section, Sections, spoken, Tick } from "@/components";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";

const { who } = words;
const PARTS = ["me", "supporter"] as const satisfies Audience[];

/**
 * /settings/who: the way between the two parts, for someone who needs both. Whatever they wrote in
 * either stays, so nothing is asked first. In the helping part it is also where to say whether they
 * live together.
 */
export function WhoScreen() {
  const router = useRouter();
  const data = useData();
  const { audience, roadmap, liveTogether } = profileOf(data);
  const { reminder, nudge } = settingsOf(data);
  // Someone who came for another person has never made a plan of their own.
  const first = !roadmap.length;
  const change = (to: Audience) => {
    void commit(changePart(store.getData(), to, now()));
    router.dismissTo("/");
    if (to === "me" && first) router.push("/welcome");
  };
  const { me, supporter } = who.parts;
  const details = {
    me: first ? me.first : me.detail,
    supporter: reminder.on || nudge.on ? supporter.reminders : supporter.detail,
  };
  const { title, yes, no } = who.liveTogether;
  return (
    <Screen title={who.title} lede={who.lede} back backTo="/settings">
      <Sections>
        <Lines>
          {PARTS.map((part) => {
            const here = part === audience;
            const { title, detail } = who.parts[part];
            return (
              <Line
                key={part}
                title={title}
                detail={here ? detail : details[part]}
                heard={here ? spoken(title, who.here) : undefined}
                end={here ? <Tick /> : undefined}
                onPress={() => (here ? router.dismissTo("/") : change(part))}
              />
            );
          })}
        </Lines>
        {audience === "supporter" ? (
          <Section title={title}>
            <Chips
              single
              label={title}
              options={[
                { value: "yes", label: yes },
                { value: "no", label: no },
              ]}
              value={liveTogether === "yes" || liveTogether === "no" ? [liveTogether] : []}
              onChange={([answer]) =>
                void commit(sayLiveTogether(store.getData(), answer ?? "skipped", now()))
              }
            />
          </Section>
        ) : null}
      </Sections>
    </Screen>
  );
}
