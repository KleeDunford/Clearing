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
