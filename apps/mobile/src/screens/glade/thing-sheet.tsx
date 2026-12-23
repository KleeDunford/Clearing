import { glade, thingWords, visitorWords } from "@clearing/content/glade";
import type { GladeView, ThingId, VisitorId } from "@clearing/core";
import { useState } from "react";
import { Button, Sheet, T } from "@/components";
import { Settle, StepSwap } from "@/components/motion";
import { isThing, isVisitor, VisitorPortrait } from "./art/characters";
import { Given, PassOnTo } from "./parts/pass-on";
import { TheThing } from "./parts/the-thing";
import { capital } from "./parts/thing-list";

type Step = { at: "thing" } | { at: "who" } | { at: "given"; to: VisitorId };

/** A thing in the glade: what it is. Who it could go to comes after, and only if they ask. */
export function ThingSheet({
  open,
  thingId: id,
  view,
  onClose,
}: {
  open: boolean;
  thingId: ThingId;
  view: GladeView;
  onClose: () => void;
}) {
  const [step, setStep] = useState<Step>({ at: "thing" });
  if (!isThing(id)) return null;
  const buttons = {
    thing: view.here.length > 0 && (
      <Button
        kind="secondary"
        label={glade.passOn.title(id)}
        onPress={() => setStep({ at: "who" })}
      />
    ),
    who: <Button kind="quiet" label={glade.passOn.cancel} onPress={onClose} />,
    given: <Button label={glade.visitors.done} onPress={onClose} />,
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={step.at === "given" ? visitorWords(step.to).name : capital(thingWords(id).the)}
      closeButton={step.at === "thing"}
      buttons={buttons[step.at]}
    >
      <StepSwap stepKey={step.at}>
        {step.at === "thing" && (
          <>
            <TheThing id={id} size={168} />
            <T>{thingWords(id).line}</T>
            {!view.here.length && <T tone="inkSoft">{glade.passOn.nobody}</T>}
          </>
        )}
        {step.at === "who" && (
          <>
            <T as="heading">{glade.passOn.title(id)}</T>
            <PassOnTo
              thingId={id}
              here={view.here}
              onGiven={(to) => setStep({ at: "given", to })}
            />
          </>
        )}
        {step.at === "given" && (
          <>
            {isVisitor(step.to) && (
              <Settle>
                <VisitorPortrait id={step.to} size={132} />
              </Settle>
            )}
            <Given visitorId={step.to} thingId={id} />
          </>
        )}
      </StepSwap>
    </Sheet>
  );
}
