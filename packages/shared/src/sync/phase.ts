/**
 * What a screen may say about a query, decided once. `answered` alone may state an absence;
 * `arriving` may summarise its rows (`summaryOf`); `partial` is offline rows never confirmed.
 */
export type QueryPhase =
  | { empty: boolean; kind: 'answered' }
  | { excluded: boolean; kind: 'unavailable' }
  | { kind: 'arriving' }
  | { kind: 'error' }
  | { kind: 'loading' }
  | { kind: 'partial' }

/** More rows may still come, the first included: a held space is worth keeping. */
export function expectingMore(phase: QueryPhase): boolean {
  return phase.kind === 'loading' || phase.kind === 'arriving'
}

/** A summary of a collection (a count, tallies, a sibling list) once it may show: answered, or
 *  arriving and not zero, since a zero claims absence. Offline fragments never summarise. */
export function summaryOf<T extends number | { readonly length: number } | { readonly size: number }>(
  phase: QueryPhase,
  value: T,
): T | undefined {
  if (phase.kind === 'answered') {
    return value
  }
  const counted: number | { readonly length: number } | { readonly size: number } = value
  const size = typeof counted === 'number' ? counted : 'size' in counted ? counted.size : counted.length
  return phase.kind === 'arriving' && size > 0 ? value : undefined
}
