import { describe, expect, it } from 'vitest'
import { claimMessage } from './claim'

describe('claimMessage', () => {
  const project = (days: number) => claimMessage({ days, kind: 'project', sessions: 5 }, 'Riss')

  it.each([0, 60])('counts a project of %i days in days', (days) => {
    expect(project(days)).toEqual({ key: 'events_accoladeProject', params: { days, name: 'Riss', sessions: 5 } })
  })

  it.each([
    [61, 2],
    [350, 11],
  ])('counts a project of %i days as %i months', (days, months) => {
    expect(project(days)).toEqual({
      key: 'events_accoladeProjectMonths',
      params: { months, name: 'Riss', sessions: 5 },
    })
  })

  it.each([
    [351, 1],
    [547, 1.5],
    [729, 2],
  ])('counts a project of %i days as %d years, in halves', (days, years) => {
    expect(project(days)).toEqual({ key: 'events_accoladeProjectYears', params: { name: 'Riss', sessions: 5, years } })
  })

  it('names the route of the hardest ascent', () => {
    expect(claimMessage({ kind: 'ceiling' }, 'Kante')).toEqual({
      key: 'events_accoladeCeiling',
      params: { name: 'Kante' },
    })
  })

  it('has one sentence for the community', () => {
    expect(claimMessage({ kind: 'community' }, 'Kante').key).toBe('events_accoladeCommunity')
  })
})
