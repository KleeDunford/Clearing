import { useState } from "react";
import { ChoiceList } from "./choice";
import { Field } from "./field";
import type { FieldProps } from "./field";

/**
 * One answer: pick a ready-made one, or write it. What is picked stands on the line as well, to
 * change. Words they wrote are never written over: when they pick another answer, theirs joins the
 * list and can be picked again.
 *
 *   <PickOrWrite label={words.title} ideas={words.options} own={words.own} value={hope}
 *     onChange={(hope, isIdea) => …} />
 */
export function PickOrWrite({
  label,
  ideas,
  own,
  ownFirst,
  value,
  onChange,
}: {
  /** The question. */
  label: string;
  ideas: readonly string[];
  /** The line to write on. */
  own: Pick<FieldProps, "label" | "placeholder" | "help" | "maxLength">;
  /** The line stands over the ready-made ones: where those can only be a guess. */
  ownFirst?: boolean;
  value: string;
  /** `isIdea`: it is one of the ready-made answers, word for word. */
  onChange: (value: string, isIdea: boolean) => void;
}) {
  const [theirs, setTheirs] = useState<string | null>(null);
  const tell = (text: string) => onChange(text, ideas.includes(text));
  const pick = (text: string) => {
    if (value.trim() && !ideas.includes(value)) setTheirs(value);
    tell(text);
  };
  const write = (text: string) => {
    if (value === theirs) setTheirs(text.trim() ? text : null);
    tell(text);
  };
  const all = theirs === null || ideas.includes(theirs) ? ideas : [...ideas, theirs];
  const line = <Field {...own} multiline value={value} onChangeText={write} />;
  return (
    <>
      {ownFirst ? line : null}
      <ChoiceList
        label={label}
        options={all.map((text) => ({ value: text, label: text }))}
        value={value}
        onChange={pick}
      />
      {ownFirst ? null : line}
    </>
  );
}
