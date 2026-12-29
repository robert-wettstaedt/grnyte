import type { RegionAccess } from '@grnyte/shared/entities/membership/region/permissions'
import { describe, expect, test } from 'vitest'
import {
  areaMenu,
  blockMenu,
  parkingMenu,
  routeMenu,
  rowActions,
  type ActionScreen,
  type MenuEntry,
  type PossibleAction,
  type RowAction,
} from './entries'

const ME = 7
const SOMEBODY = 8

const access = (...permissions: string[]): RegionAccess[] => [{ permissions, regionFk: 1 }]
const EDIT = ['region.read', 'region.edit']

/** The columns of decision 27's table: a role, and who made the row. */
const VIEWERS = {
  admin: { access: access(...EDIT, 'region.delete', 'region.admin'), createdBy: SOMEBODY },
  creator: { access: access(...EDIT), createdBy: ME },
  maintainer: { access: access(...EDIT), createdBy: SOMEBODY },
  stranger: { access: [], createdBy: SOMEBODY },
  user: { access: access('region.read'), createdBy: SOMEBODY },
}
type Viewer = keyof typeof VIEWERS

const MENUS = {
  area: (viewer: Viewer) => area(viewer, 'area', 0),
  block: (viewer: Viewer) => blockMenu(VIEWERS[viewer].access, ME, row(viewer)),
  parking: (viewer: Viewer) => parkingMenu(VIEWERS[viewer].access, { regionFk: 1 }),
  route: (viewer: Viewer) => routeMenu(VIEWERS[viewer].access, ME, row(viewer)),
  sector: (viewer: Viewer) => area(viewer, 'sector', 2),
}
const row = (viewer: Viewer) => ({ createdBy: VIEWERS[viewer].createdBy, regionFk: 1 })
const area = (viewer: Viewer, type: 'area' | 'sector' | null, blockCount: number) =>
  areaMenu(VIEWERS[viewer].access, ME, { ...row(viewer), blockCount, type })

const TABLE: Record<keyof typeof MENUS, Record<Viewer, MenuEntry[]>> = {
  area: {
    admin: ['edit', 'move', 'merge', 'delete'],
    creator: ['edit', 'move', 'merge', 'delete'],
    maintainer: ['edit', 'move', 'report'],
    stranger: [],
    user: ['report'],
  },
  block: {
    admin: ['edit-topos', 'edit', 'move-on-map', 'move', 'merge', 'delete'],
    creator: ['edit-topos', 'edit', 'move-on-map', 'move', 'merge', 'delete'],
    maintainer: ['edit-topos', 'edit', 'move-on-map', 'move', 'report'],
    stranger: [],
    user: ['report'],
  },
  parking: { admin: ['delete'], creator: [], maintainer: [], stranger: [], user: [] },
  route: {
    admin: ['edit', 'edit-line', 'move', 'merge', 'delete'],
    creator: ['edit', 'edit-line', 'move', 'merge', 'delete'],
    maintainer: ['edit', 'edit-line', 'move', 'report'],
    stranger: [],
    user: ['report'],
  },
  sector: {
    admin: ['add-parking', 'edit', 'reorder-blocks', 'move', 'merge', 'delete'],
    creator: ['add-parking', 'edit', 'reorder-blocks', 'move', 'merge', 'delete'],
    maintainer: ['add-parking', 'edit', 'reorder-blocks', 'move', 'report'],
    stranger: [],
    user: ['report'],
  },
}

describe('the more menu', () => {
  const cases = Object.entries(TABLE).flatMap(([screen, viewers]) =>
    Object.entries(viewers).map(([viewer, entries]) => [screen, viewer, entries] as const),
  )
  test.each(cases)('of %s for %s', (screen, viewer, entries) => {
    expect(MENUS[screen as keyof typeof MENUS](viewer as Viewer)).toEqual(entries)
  })

  test('offers no reordering of a single block', () => {
    expect(area('maintainer', 'sector', 1)).not.toContain('reorder-blocks')
  })

  test('offers no report to a user who made the row before losing the edit right', () => {
    expect(blockMenu(VIEWERS.user.access, ME, { createdBy: ME, regionFk: 1 })).toEqual([])
  })
})

describe('the action row', () => {
  const EVERY: PossibleAction[] = ['directions', 'save', 'share', 'show-on-map']
  test.each<[ActionScreen, PossibleAction[], RowAction[]]>([
    ['area', EVERY, ['save', 'show-on-map', 'more']],
    ['sector', EVERY, ['directions', 'show-on-map', 'save', 'more']],
    ['block', EVERY, ['directions', 'show-on-map', 'save', 'more']],
    ['route', EVERY, ['directions', 'show-on-map', 'save', 'more']],
    ['block', ['save', 'share'], ['save', 'more']],
    ['sector', ['save', 'share', 'show-on-map'], ['save', 'show-on-map', 'more']],
  ])('of %s with %j, the main button first', (screen, possible, actions) => {
    expect(rowActions(screen, possible, ['report'])).toEqual(actions)
  })

  test('has share in the place of an empty menu', () => {
    expect(rowActions('block', EVERY, [])).toEqual(['directions', 'show-on-map', 'save', 'share'])
  })

  test('has the menu while the role is not known', () => {
    expect(rowActions('block', EVERY, undefined)).toEqual(['directions', 'show-on-map', 'save', 'more'])
  })

  test('of parking ends with share and has no save', () => {
    expect(rowActions('parking', EVERY, [])).toEqual(['directions', 'show-on-map', 'share'])
    expect(rowActions('parking', ['save', 'share'], [])).toEqual(['share'])
  })
})
