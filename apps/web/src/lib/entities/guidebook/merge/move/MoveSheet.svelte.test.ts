import '$lib/components/overlay/Modal/sheetTestEnv'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { beforeAll, beforeEach, expect, it, vi } from 'vitest'

const answered = <T>(data: T) => ({ data, phase: { empty: false, kind: 'answered' } })
const area = (id: number, name: string, type: string, parentFk: null | number = null) => ({
  areas: [],
  id,
  name,
  parentFk,
  regionFk: 1,
  type,
})
// A row made offline has a negative id until it uploads.
const areas = [area(3, 'Nord', 'sector'), area(-30, 'Neuer Sektor', 'sector'), area(-31, 'Neues Gebiet', 'area')]
const block = (id: number, name: string) => ({ areaFk: 3, areas: [], id, name, order: 0, regionFk: 1 })
const blocks = [block(7, 'Riff'), block(-70, 'Ufo')]

vi.mock('$lib/entities/guidebook/area/model/resources.svelte', () => ({ areaMapList: () => answered(areas) }))
vi.mock('$lib/entities/guidebook/block/model/resources.svelte', () => ({
  blockMapList: () => answered(blocks),
  blockRouteList: () => answered([]),
}))
vi.mock('$lib/entities/guidebook/topo/model/resources.svelte', () => ({ blockTopoList: () => answered([]) }))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({ userRegions: [{ name: 'Franken', permissions: ['region.edit'], regionFk: 1 }] }),
}))
const { moveWithUndo } = vi.hoisted(() => ({ moveWithUndo: vi.fn(async () => {}) }))
vi.mock('./moves', () => ({ moveWithUndo }))

const { default: MoveSheet } = await import('./MoveSheet.svelte')
const press = async (name: RegExp) => fireEvent.click(await screen.findByRole('button', { name }))

// The sheet's chunk, which would otherwise load inside the first test's wait.
beforeAll(() => import('$lib/components/overlay/Modal/Modal.mobile.svelte'), 30_000)
beforeEach(() => moveWithUndo.mockClear())

it.each([
  ['routes', 7, 'Ufo', -70],
  ['blocks', 3, 'Neuer Sektor', -30],
  ['areas', null, 'Neues Gebiet', -31],
] as const)('moves %s into a place made offline that has not uploaded', async (kind, from, name, id) => {
  render(MoveSheet, { from, ids: [99], kind, name: 'Karma', open: true, regionFk: 1 })

  await press(new RegExp(name))
  await press(new RegExp(`Move to ${name}`))

  expect(moveWithUndo).toHaveBeenCalledWith(kind, [99], id, name)
})
