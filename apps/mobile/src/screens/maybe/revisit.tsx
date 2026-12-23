import type { MaybeBox } from "@clearing/core";
import { maybeWords } from "@clearing/content/maybe";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Button, Empty, Screen } from "@/components";
import { StepSwap } from "@/components/motion";
import { useData, useToday } from "@/data";
import { BoxForm } from "./box-form";
import { BoxPage, isOpen } from "./box-page";
import { Look } from "./look";
import { Saved } from "./saved";

/** /maybe/<id>, and /maybe/new to start one. A box whose day has come goes straight to the question. */
export function MaybeRevisitScreen({ id }: { id: string }) {
  const router = useRouter();
  const today = useToday();
  const box = useData().maybeBoxes[id];
  const due = (b: MaybeBox | undefined) => !!b && isOpen(b) && b.revisitOn <= today;
  const start = (b: MaybeBox | undefined) => (due(b) ? "look" : "page");
  const [view, setView] = useState<"page" | "look" | "change">(() => start(box));
  const [made, setMade] = useState<MaybeBox | null>(null);
  const leave = () => (router.canGoBack() ? router.back() : router.replace("/maybe"));

  if (made)
    return (
      <StepSwap stepKey="saved">
        <Saved box={made} onDone={leave} />
      </StepSwap>
    );
  if (id === "new")
    return (
      <StepSwap stepKey="new">
        <BoxForm onSaved={setMade} onLeave={leave} />
      </StepSwap>
    );
  if (!box) return <Missing />;
  return (
    <StepSwap stepKey={view} direction={view === "page" ? "back" : "forward"}>
      {view === "change" ? (
        <BoxForm box={box} onSaved={(b) => setView(start(b))} onLeave={() => setView(start(box))} />
      ) : view === "look" ? (
        <Look
          box={box}
          onChange={() => setView("change")}
          onBack={() => (due(box) ? leave() : setView("page"))}
          onLeave={leave}
        />
      ) : (
        <BoxPage
          box={box}
          onLook={() => setView("look")}
          onChange={() => setView("change")}
          onRemoved={leave}
        />
      )}
    </StepSwap>
  );
}

function Missing() {
  const router = useRouter();
  const { title, body, back } = maybeWords.missing;
  return (
    <Screen back backTo="/maybe" title={title}>
      <Empty art="box" body={body}>
        <Button label={back} onPress={() => router.replace("/maybe")} />
      </Empty>
    </Screen>
  );
}
