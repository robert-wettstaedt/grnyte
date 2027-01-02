import { FEED_NOW } from '../../feed/entry/stories.fixture'
import { gradesOf } from '../../route/gradesOf.fixture'
import type { InboxAbout, InboxRowView } from './words'

export const GRADE_OF = gradesOf({ 13: '6B', 16: '7A' })

const riss = { gradeFk: 13, name: 'Riss', places: ['Paese', 'Nordblock'], rating: 2, routeId: 4 }

export const ABOUT = {
  area: { entity: { name: 'Chironico', places: ['Tessin'] }, ref: { id: '1', type: 'area' } },
  ascent: { entity: { ...riss, ascentType: 'flash' }, ref: { id: '7', type: 'ascent' } },
  block: { entity: { name: 'Nordblock', places: ['Chironico', 'Paese'] }, ref: { id: '5', type: 'block' } },
  route: { entity: riss, ref: { id: '4', type: 'route' } },
  sector: { entity: { name: 'Paese', places: ['Chironico'], sector: true }, ref: { id: '2', type: 'area' } },
} satisfies Record<string, InboxAbout>

/** A read reply by Jonas about a route, two hours old, unless it says otherwise. */
export const rowOf = (more: Partial<InboxRowView> = {}): InboxRowView => ({
  about: ABOUT.route,
  createdAt: FEED_NOW - 2 * 3_600_000,
  id: 1,
  lead: { kind: 'person', name: 'Jonas' },
  region: undefined,
  sentence: { key: 'notifications_commentReply', params: { actor: 'Jonas' } },
  unread: false,
  ...more,
})
