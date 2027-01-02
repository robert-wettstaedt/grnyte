import { areasBack, blocksBack, routesBack } from '#entities/device/moveBack'
import { offBlockLinesFingerprint } from '#entities/device/offBlockLines'
import { expect, it } from 'vitest'

it('puts areas back under each of their old parents, the top level included', () => {
  const previous = [
    { id: 'a', parentId: 'north' },
    { id: 'b', parentId: null },
    { id: 'c', parentId: 'north' },
  ]
  expect(areasBack(previous, { to: 'south', undoes: 'w1' })).toEqual([
    { areaIds: ['a', 'c'], parentId: 'north', undoes: 'w1', was: { a: 'south', c: 'south' } },
    { areaIds: ['b'], parentId: null, undoes: 'w1', was: { b: 'south' } },
  ])
})

it('puts a block back into its slot, and names only the blocks that moved', () => {
  const back = blocksBack([{ areaId: 'north', order: ['x', 'b', 'y'] }], {
    moved: new Set(['b']),
    to: 'south',
    undoes: 'w1',
  })
  expect(back).toEqual([
    { areaId: 'north', blockIds: ['b'], restoreOrder: ['x', 'b', 'y'], undoes: 'w1', was: { b: 'south' } },
  ])
})

it('puts a route back with the promise that no line goes', () => {
  expect(routesBack([{ blockId: 1, id: 7 }], { to: 2, undoes: undefined })).toEqual([
    { blockId: 1, routeIds: [7], topoLines: offBlockLinesFingerprint([]), undoes: undefined, was: { 7: 2 } },
  ])
})
