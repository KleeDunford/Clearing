import { Children, isValidElement } from "react";
import type { ReactNode } from "react";

/**
 * One name out of several pieces of text, with a stop after each: "Kitchen. Cook a real meal". A
 * piece that ends in a mark of its own keeps that, and an empty one is left out.
 */
export const spoken = (...parts: (string | null | undefined | false)[]) =>
  parts
    .filter((part) => !!part)
    .reduce<string>(
      (all, part) => (all ? `${all}${/[.?!:]$/.test(all) ? "" : "."} ${part}` : `${part}`),
      "",
    );

/** The words that a screen gave as elements, for as far as they can be seen from here. */
export const wordsIn = (node: ReactNode): string =>
  Children.toArray(node)
    .map((part) =>
      isValidElement<{ children?: ReactNode }>(part) ? wordsIn(part.props.children) : `${part}`,
    )
    .filter(Boolean)
    .join(" ");
