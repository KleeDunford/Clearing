/**
 * Two people who live together need other words here and there than someone who visits: our home,
 * and no car. Where a line differs, both readings stand side by side, `either(visiting, together)`,
 * and `read` picks one. A line that is only for one of them has `undefined` for the other, and
 * leaves its list.
 */
export interface Either<T> {
  visiting: T;
  together: T;
}
export const either = <A, B>(visiting: A, together: B): Either<A | B> => ({ visiting, together });

type Fn = (...args: never[]) => unknown;

/** T, written down with two readings wherever that is needed. */
export type Written<T> =
  | Either<T | undefined>
  | (T extends Fn
      ? T
      : T extends readonly (infer I)[]
        ? readonly Written<I>[]
        : T extends object
          ? { [K in keyof T]: Written<T[K]> }
          : T);

/** The other way round: what is left once a reading is picked. */
export type Read<T> =
  T extends Either<infer W>
    ? Read<W>
    : T extends Fn
      ? T
      : T extends [infer First, ...infer Rest]
        ? [Read<First>, ...Read<Rest>]
        : T extends readonly (infer I)[]
          ? Exclude<Read<I>, undefined>[]
          : T extends object
            ? { [K in keyof T]: Read<T[K]> }
            : T;

const isEither = (value: object): value is Either<unknown> =>
  "visiting" in value && "together" in value;

export function read<T>(words: T, together: boolean): Read<T> {
  const pick = (value: unknown): unknown => {
    if (value === null || typeof value !== "object") return value;
    if (isEither(value)) return pick(together ? value.together : value.visiting);
    if (Array.isArray(value)) return value.map(pick).filter((item) => item !== undefined);
    return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, pick(inner)]));
  };
  return pick(words) as Read<T>;
}
