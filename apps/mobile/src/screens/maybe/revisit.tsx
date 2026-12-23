import { isDueBox } from "@clearing/core";
import type { MaybeBox } from "@clearing/core";
import { maybeWords } from "@clearing/content/maybe";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Button, Empty, Screen } from "@/components";
import { StepSwap } from "@/components/motion";
import { Steady } from "@/components/steady";
import { useData, useToday } from "@/data";
import { BoxForm } from "./box-form";
import { BoxPage } from "./box-page";
import { Look } from "./look";
import { Saved } from "./saved";

/** /maybe/<id>, and /maybe/new to start one. A box whose day has come goes straight to the question. */
export function MaybeRevisitScreen({ id }: { id: string }) {
  const router = useRouter();
  const today = useToday();
  const box = useData().maybeBoxes[id];
  const start = (b: MaybeBox | undefined) => (b && isDueBox(b, today) ? "look" : "page");
  const [view, setView] = useState<"page" | "look" | "change">(() => start(box));
  const [made, setMade] = useState<MaybeBox | null>(null);
  const left = useRef(false);
  const leave = () => {
    if (left.current) return;
    left.current = true;
    if (router.canGoBack()) router.back();
    else router.replace("/maybe");
  };

  if (id === "new")
    return (
      <Steady on={made ? "saved" : "new"}>
        <StepSwap stepKey={made ? "saved" : "new"}>
          {made ? (
            <Saved box={made} onDone={leave} />
          ) : (
            <BoxForm onSaved={setMade} onLeave={leave} />
          )}
        </StepSwap>
      </Steady>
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
          onBack={() => (isDueBox(box, today) ? leave() : setView("page"))}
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
