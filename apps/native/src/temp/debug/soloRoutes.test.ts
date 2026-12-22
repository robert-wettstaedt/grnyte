import { describe, expect, it } from 'vitest'
import { soloRoutes } from './soloRoutes'

const ME = 7
const routes = [
  { id: 'r1', region_fk: 1 },
  { id: 'r2', region_fk: 2 },
]
const mine = (region_fk: number) => ({ is_active: 1, region_fk, user_fk: ME })

describe('soloRoutes', () => {
  it('offers the routes of a region the account is alone in, and none of a region with a second active member', () => {
    const members = [mine(1), mine(2), { is_active: 1, region_fk: 2, user_fk: 8 }]

    expect(soloRoutes({ activitySynced: true, me: ME, members, routes })).toEqual([routes[0]])
  })

  it('does not count a member who is no longer active', () => {
    const members = [mine(2), { is_active: 0, region_fk: 2, user_fk: 8 }]

    expect(soloRoutes({ activitySynced: true, me: ME, members, routes })).toEqual([routes[1]])
  })

  it('offers none while the other members have not synced, though only the account’s own row shows', () => {
    expect(soloRoutes({ activitySynced: false, me: ME, members: [mine(1)], routes })).toEqual([])
  })

  it('offers none of a region the account is not an active member of, or before its own row has synced', () => {
    const members = [{ is_active: 0, region_fk: 1, user_fk: ME }]

    expect(soloRoutes({ activitySynced: true, me: ME, members, routes })).toEqual([])
    expect(soloRoutes({ activitySynced: true, me: undefined, members: [mine(1)], routes })).toEqual([])
  })
})
