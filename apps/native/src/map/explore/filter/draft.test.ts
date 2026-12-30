// @vitest-environment jsdom
import type { ParsedRouteFilter } from '@grnyte/shared/map/explore/filter'
import { act, createElement, useState, type ReactNode } from 'react'
// @ts-expect-error -- its types are not installed, and only the tests need it
import { flushSync } from 'react-dom'
// @ts-expect-error -- as above
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import MapFilterRoute from '../../../app/map-filter'
import MapFilterClimbersRoute from '../../../app/map-filter/climbers'
import MapFilterTagsRoute from '../../../app/map-filter/tags'
import { m } from '../../../paraglide/messages'
import type { BarAction } from '../../sheet/SheetBar'
import { ExploreProvider, useExplore } from '../state'
import { DraftProvider, type GradeBounds } from './draft'

/** What the last render handed to each control, by its name: all a tap reaches while JS is busy. */
const controls = vi.hoisted(() => new Map<string, (value?: unknown) => void>())
const onApplied = vi.hoisted(() => vi.fn<(filter: ParsedRouteFilter) => void>())
/** The draft whose routes are read: with the range in it, every move of a thumb would read them again. */
const reads = vi.hoisted(() => vi.fn<(filter: ParsedRouteFilter) => { synced: boolean }>(() => ({ synced: false })))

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
vi.mock('../match/useMatches', () => ({ useMatches: reads }))
vi.mock('../../place/places', () => ({ usePlacesOpen: () => ({ closeSheet: vi.fn() }) }))
vi.mock('../results/useResults', () => ({ useResults: () => ({}) }))
vi.mock('./useFilterOptions', () => ({
  useFilterOptions: () => ({
    firstAscensionists: ['Ada', 'Bo', 'Cy'].map((name, at) => ({ ids: [at + 1], name })),
    grades: [{}],
    tags: ['high', 'roof', 'slab'],
  }),
}))

const tap = (name: string, value?: unknown) => controls.get(name)?.(value)

function Applied() {
  onApplied(useExplore().filter)
  return null
}

/** Taps on the open sheet that all come before the next render, and what "Apply" then hands to the map. */
function apply(...taps: Parameters<typeof tap>[]) {
  act(() => {
    taps.forEach((one) => tap(...one))
    tap(m.common_apply())
  })
  return onApplied.mock.lastCall![0]
}

/** Presses a button of the sheet's bar and opens the sheet again before React has time for what can wait, as on a map that
 *  takes seconds to draw. The routes the new sheet reads are those of its draft. */
function reopenedAfter(button: string) {
  act(() => {
    tap(button)
    flushSync(() => tap('sheet', false))
    flushSync(() => tap('sheet', true))
  })
  return reads.mock.lastCall![0]
}

function Sheet() {
  const [open, setOpen] = useState(true)
  controls.set('sheet', setOpen as (value: unknown) => void)
  // A stack keeps the pages below the open one, so all three stand on one draft.
  const pages = [MapFilterRoute, MapFilterTagsRoute, MapFilterClimbersRoute].map((page) => createElement(page))
  return open ? createElement(DraftProvider, null, ...pages) : null
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  controls.clear()
  const root = createRoot(document.createElement('div'))
  act(() => root.render(createElement(ExploreProvider, null, createElement(Applied), createElement(Sheet))))
})
afterEach(() => vi.unstubAllGlobals())

it('keeps every one of three quick taps on tags', () => {
  expect(apply(['high'], ['roof'], ['slab']).filter.tags).toEqual(['high', 'roof', 'slab'])
})

it('keeps every one of three quick taps on climbers', () => {
  expect(apply(['Ada'], ['Bo'], ['Cy']).filter.firstAscensionists).toEqual([1, 2, 3])
})

it('keeps quick changes to different rows', () => {
  const filter = apply(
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
  expect(apply(['roof'], ['high']).filter.tags).toEqual(['roof'])
})

it('reads the routes without the range, also after a tap that follows it', () => {
  act(() => tap('range', { maxGrade: 9, minGrade: 4 }))
  act(() => tap('high'))
  const { filter } = reads.mock.lastCall![0]
  expect(filter.tags).toEqual(['high'])
  expect([filter.minGrade, filter.maxGrade]).toEqual([undefined, undefined])
})

it('shows the filter just applied when it opens again before the map has followed', () => {
  act(() => tap('high'))
  expect(reopenedAfter(m.common_apply()).filter.tags).toEqual(['high'])
})

it('shows no filter when it opens again right after a reset', () => {
  apply(['high'])
  expect(reopenedAfter(m.common_reset()).filter.tags).toBeUndefined()
})
