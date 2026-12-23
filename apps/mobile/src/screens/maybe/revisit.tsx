import type { MaybeBox } from "@clearing/core";
import { maybeWords } from "@clearing/content/maybe";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Button, Empty, Screen } from "@/components";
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
  const [view, setView] = useState<"page" | "look" | "change">(() => (due(box) ? "look" : "page"));
  const [made, setMade] = useState<MaybeBox | null>(null);
  const leave = () => (router.canGoBack() ? router.back() : router.replace("/maybe"));

  if (made) return <Saved box={made} onDone={leave} />;
  if (id === "new") return <BoxForm onSaved={setMade} onLeave={leave} />;
  if (!box)
    return (
      <Screen back backTo="/maybe" title={maybeWords.missing.title}>
        <Empty art="box" body={maybeWords.missing.body}>
          <Button label={maybeWords.missing.back} onPress={() => router.replace("/maybe")} />
        </Empty>
      </Screen>
    );
  if (view === "change")
    return (
      <BoxForm
        box={box}
        onSaved={(b) => setView(due(b) ? "look" : "page")}
        onLeave={() => setView(due(box) ? "look" : "page")}
      />
    );
  if (view === "look") return <Look box={box} onChange={() => setView("change")} onLeave={leave} />;
  return (
    <BoxPage
      box={box}
      onLook={() => setView("look")}
      onChange={() => setView("change")}
      onRemoved={leave}
    />
  );
}
