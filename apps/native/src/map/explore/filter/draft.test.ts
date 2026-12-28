// @vitest-environment jsdom
import type { ParsedRouteFilter } from '@grnyte/shared/map/explore/filter'
import { act, createElement, type ReactNode } from 'react'
// @ts-expect-error -- its types are not installed, and only the tests need it
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import MapFilterRoute from '../../../app/map-filter'
import MapFilterClimbersRoute from '../../../app/map-filter/climbers'
import MapFilterTagsRoute from '../../../app/map-filter/tags'
import { m } from '../../../paraglide/messages'
import type { BarAction } from '../../sheet/SheetBar'
import { DraftProvider, type GradeBounds } from './draft'

/** What the last render handed to each control, by its name: all a tap reaches while JS is busy. */
const controls = vi.hoisted(() => new Map<string, (value?: unknown) => void>())
/** The draft whose routes are read: with the range in it, every move of a thumb would read them again. */
const reads = vi.hoisted(() => vi.fn<(filter: ParsedRouteFilter) => { synced: boolean }>(() => ({ synced: false })))
const setFilter = vi.hoisted(() => vi.fn<(filter: ParsedRouteFilter) => void>())

vi.mock('expo-router', () => ({ router: { push: vi.fn() }, Stack: { Screen: () => null } }))
vi.mock('@expo/ui', () => {
  const Group = ({ children }: { children: ReactNode }) => children
  const ListItem = ({ children, onPress }: { children: string; onPress: () => void }) => {
    controls.set(children, onPress)
    return null
  }
  return { FieldGroup: { Section: Group, SectionFooter: Group }, ListItem, RNHostView: Group, Text: Group }
})
vi.mock('../../sheet/SheetForm', () => ({ SheetForm: ({ children }: { children: ReactNode }) => children }))
vi.mock('../../sheet/SheetBar', () => ({
  SheetBar: ({ actions }: { actions: BarAction[] }) => {
    actions.forEach(({ label, onPress }) => controls.set(label, onPress))
    return null
  },
}))
vi.mock('../../../forms/fields/tags/selectable', () => ({
  selectable: (_: boolean, onPress: () => void) => ({ onPress }),
}))
vi.mock('./rows/leading', () => ({ leading: () => ({}) }))
const row = vi.hoisted(() => ({ label, onChange }: { label: string; onChange: (value: unknown) => void }) => {
  controls.set(label, onChange)
  return null
})
vi.mock('./rows/toggleRow', () => ({ toggleRow: row }))
vi.mock('./rows/usePickerRow', () => ({ usePickerRow: () => row }))
vi.mock('./range/GradeSection', () => ({
  GradeSection: ({ onRange }: { onRange: (range: GradeBounds) => void }) => {
    controls.set('range', onRange as (value: unknown) => void)
    return null
  },
}))
vi.mock('../../../ui/notice/SearchNotice', () => ({ SearchNotice: () => null }))
vi.mock('../search/ClimberSearch', () => ({ ClimberSearch: () => null }))
vi.mock('../match/useMatches', () => ({ useMatches: reads }))
vi.mock('../../place/places', () => ({ usePlacesOpen: () => ({ closeSheet: vi.fn() }) }))
vi.mock('../state', () => {
  const NO_FILTER = { ascentStatus: undefined, favoritesOnly: false, filter: {} }
  return { NO_FILTER, useExplore: () => ({ filter: NO_FILTER, setFilter }) }
})
vi.mock('./useFilterOptions', () => ({
  useFilterOptions: () => ({
    firstAscensionists: ['Ada', 'Bo', 'Cy'].map((name, at) => ({ ids: [at + 1], name })),
    grades: [{}],
    tags: ['high', 'roof', 'slab'],
  }),
}))

const tap = (name: string, value?: unknown) => controls.get(name)?.(value)

/** Taps on the open sheet that all come before the next render, and what "Apply" then hands to the map. */
function applied(...taps: Parameters<typeof tap>[]) {
  act(() => {
    taps.forEach((one) => tap(...one))
    tap(m.common_apply())
  })
  return setFilter.mock.lastCall?.[0]
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  controls.clear()
  setFilter.mockClear()
  // A stack keeps the pages below the open one, so all three stand on one draft.
  const pages = [MapFilterRoute, MapFilterTagsRoute, MapFilterClimbersRoute].map((page) => createElement(page))
  const root = createRoot(document.createElement('div'))
  act(() => root.render(createElement(DraftProvider, null, ...pages)))
})
afterEach(() => vi.unstubAllGlobals())

it('keeps every one of three quick taps on tags', () => {
  expect(applied(['high'], ['roof'], ['slab'])?.filter.tags).toEqual(['high', 'roof', 'slab'])
})

it('keeps every one of three quick taps on climbers', () => {
  expect(applied(['Ada'], ['Bo'], ['Cy'])?.filter.firstAscensionists).toEqual([1, 2, 3])
})

it('keeps quick changes to different rows', () => {
  const filter = applied(
    [m.filter_rating(), '2'],
    [m.filter_ascent(), 'todo'],
    [m.filter_favoritesOnly(), true],
    [m.filter_hasTopo(), true],
    [m.filter_hasBeta(), true],
    ['range', { maxGrade: 9, minGrade: 4 }],
  )
  expect(filter).toEqual({
    ascentStatus: 'todo',
    favoritesOnly: true,
    filter: { hasBeta: true, hasTopo: true, maxGrade: 9, minGrade: 4, minRating: 2 },
  })
})

it('keeps what was drawn before, and takes a second tap on it back', () => {
  act(() => tap('high'))
  expect(applied(['roof'], ['high'])?.filter.tags).toEqual(['roof'])
})

it('reads the routes without the range, also after a tap that follows it', () => {
  act(() => tap('range', { maxGrade: 9, minGrade: 4 }))
  act(() => tap('high'))
  const { filter } = reads.mock.lastCall![0]
  expect(filter.tags).toEqual(['high'])
  expect([filter.minGrade, filter.maxGrade]).toEqual([undefined, undefined])
})
