/**
 * Moving through a short flow. The trail is the list of steps the person has been through, and its
 * last entry is where they are. Keeping it in the draft means Back goes where they really came
 * from, even after a jump, and a draft opened tomorrow opens at the same step.
 */
export type Trail<S extends string> = [S, ...S[]];

export const stepOf = <S extends string>(trail: Trail<S>): S => trail[trail.length - 1] ?? trail[0];

export function goTo<S extends string>(trail: Trail<S>, step: S): Trail<S> {
  return stepOf(trail) === step ? trail : [...trail, step];
}

/** The next step in `steps`. Stays put at the end. */
export function goNext<S extends string>(steps: readonly S[], trail: Trail<S>): Trail<S> {
  const next = steps[steps.indexOf(stepOf(trail)) + 1];
  return next ? goTo(trail, next) : trail;
}

/** The last step visited that still belongs to the flow. Stays put at the start. */
export function goBack<S extends string>(steps: readonly S[], trail: Trail<S>): Trail<S> {
  const [first, ...rest] = trail;
  return [first, ...rest.slice(0, -1).filter((s) => steps.includes(s))];
}

/** 0 at the first step, 1 at the last, for the progress bar. */
export function progressOf<S extends string>(steps: readonly S[], trail: Trail<S>): number {
  return Math.max(0, steps.indexOf(stepOf(trail))) / (steps.length - 1);
}
