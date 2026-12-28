/**
 * The one claim a send's card is allowed to make about it.
 *
 * At most one, ranked, chosen by the system and not customisable, which is Strava's shipped rule
 * and is stricter than it looks: a card that lists every achievement makes the rare one
 * illegible, so the rest belongs on the ascent's own screen.
 *
 * Both claims are facts the climber logged rather than judgements of what the ascent meant to them.
 * That is deliberate: nothing here knows about the year somebody had, so nothing here says so.
 */
export type Accolade =
  | {
      /** Days from the first attempt of the run to the send. */
      days: number
      kind: 'project'
      /** Days the climber turned up for it, the send included: rows of one day count once. */
      sessions: number
    }
  | { kind: 'ceiling' }

/**
 * Read a stored claim back, or nothing when the column holds something this version cannot use.
 *
 * Never throws. The column is written by one function and read by one card, but it is still a text
 * column in a database: an older shape, a hand-edited row or a half-written value must render as
 * "no claim" rather than take the feed down.
 */
export function parseAccolade(stored: null | string | undefined): Accolade | undefined {
  if (stored == null || stored.length === 0) {
    return undefined
  }

  try {
    const parsed: unknown = JSON.parse(stored)

    if (parsed == null || typeof parsed !== 'object') {
      return undefined
    }

    const claim = parsed as Partial<Accolade>

    if (claim.kind === 'ceiling') {
      return { kind: 'ceiling' }
    }

    if (claim.kind === 'project' && typeof claim.days === 'number' && typeof claim.sessions === 'number') {
      return { days: claim.days, kind: 'project', sessions: claim.sessions }
    }

    return undefined
  } catch {
    return undefined
  }
}
