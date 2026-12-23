import { pauseWords, placeLabels, routeLabels, toOptions } from "@clearing/content/pause";
import { photoWords } from "@clearing/content/notebook";
import { asksRoute, parsePrice, routeOf } from "@clearing/core";
import type { PauseDraft } from "@clearing/core";
import { useState } from "react";
import { Chips, Field, More, PhotoField } from "@/components";
import { useData } from "@/data";
import { Ask } from "../ask";
import type { StepProps } from "../flow";

const words = pauseWords.item;

/** What it is and where they are. Thinking it through also asks how it comes in, its price and a photo. */
export function ItemStep({
  draft,
  set,
  onAdding,
}: StepProps & { onAdding: (adding: boolean) => void }) {
  const full = draft.length === "full";
  const [price, setPrice] = useState(draft.price === null ? "" : String(draft.price));
  /** A free thing has no price, so nothing asks for one and nothing typed before stays behind. */
  const change = (patch: Partial<Pick<PauseDraft, "place" | "route">>) =>
    set({
      ...patch,
      price: routeOf({ ...draft, ...patch }) === "bought" ? parsePrice(price) : null,
    });
  // Folded away until it is wanted, but never when there is a photo in it.
  const [showPhoto] = useState(draft.photoId !== null);
  const savedId = useData().pauses[draft.id]?.photoId;
  const photo = (
    <PhotoField
      id={draft.photoId}
      savedId={savedId}
      item={draft.item.trim()}
      onChange={(photoId) => set({ photoId })}
      onBusy={onAdding}
    />
  );
  const priceWrong = price.trim() !== "" && parsePrice(price) === null;
  return (
    <>
      <Field
        label={words.itemLabel}
        placeholder={words.itemPlaceholder}
        value={draft.item}
        onChangeText={(item) => set({ item })}
        maxLength={80}
        returnKeyType="done"
      />
      <Ask label={words.placeLabel}>
        <Chips
          single
          label={words.placeLabel}
          options={toOptions(placeLabels)}
          value={draft.place ? [draft.place] : []}
          onChange={([place = null]) => change({ place })}
        />
      </Ask>
      {full && asksRoute(draft) ? (
        <Ask label={words.routeLabel}>
          <Chips
            single
            label={words.routeLabel}
            options={toOptions(routeLabels)}
            value={draft.route ? [draft.route] : []}
            onChange={([route = null]) => change({ route })}
          />
        </Ask>
      ) : null}
      {full && routeOf(draft) === "bought" ? (
        <Field
          label={words.priceLabel}
          help={words.priceHelp}
          error={priceWrong ? words.priceError : undefined}
          value={price}
          onChangeText={(text) => {
            setPrice(text);
            set({ price: parsePrice(text) });
          }}
          keyboardType="decimal-pad"
          maxLength={12}
        />
      ) : null}
      {full ? showPhoto ? photo : <More label={photoWords.add}>{photo}</More> : null}
    </>
  );
}
