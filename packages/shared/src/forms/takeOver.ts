import { differs, restoreList } from './was'

/** The form's fields that are lists, each with what names an entry of it. */
export type Lists<Values> = {
  [Field in keyof Values]?: Values[Field] extends (infer Entry)[] ? (entry: Entry) => string : never
}

interface OpenForm<Values> {
  lists?: Lists<Values>
  /** What the next save replaces. */
  seed: Values
  /** Whether the form leaves a field alone, such as one with a choice between two versions. */
  stays: (field: string) => boolean
  /** The row as it is on the device now. A field that is `undefined` is not known yet. */
  stored: Values
  values: Values
}

/** An open form with what others changed meanwhile: only what moves is another object. A field changed in it keeps its
 *  seed, so that the server can refuse it. */
export function takeOver<Values extends Record<string, unknown>>({
  lists = {},
  seed,
  stays,
  stored,
  values,
}: OpenForm<Values>): { seed: Values; values: Values } {
  const next = { seed: { ...seed }, values: { ...values } }
  for (const field of Object.keys(stored) as (keyof Values & string)[]) {
    const now = stored[field]
    if (now === undefined || stays(field)) continue
    const id = lists[field] as ((entry: unknown) => string) | undefined
    if (id == null && differs(seed[field], values[field])) continue
    const own = { [field]: values[field], was: { [field]: seed[field] } }
    const shown = id == null ? now : (restoreList(now as unknown[], [own], field, id) as typeof now)
    // The order of a list is no change, and neither is a space typed at the end of a text: it stays.
    const read = (value: unknown) => (id == null ? value : (value as unknown[]).map(id).sort())
    if (differs(read(values[field]), read(shown))) next.values[field] = shown
    if (differs(read(seed[field]), read(now))) next.seed[field] = now
  }
  return next
}
