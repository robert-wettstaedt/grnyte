import type { Ascent } from '../../ascents/ascent'

/** Votes per grade id: every ascent that gives a grade is one. */
export function votesOf(ascents: readonly Pick<Ascent, 'gradeFk'>[]): Map<number, number> {
  const votes = new Map<number, number>()
  for (const { gradeFk } of ascents) if (gradeFk != null) votes.set(gradeFk, (votes.get(gradeFk) ?? 0) + 1)
  return votes
}
