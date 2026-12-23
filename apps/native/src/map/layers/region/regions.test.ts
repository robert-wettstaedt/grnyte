import { describe, expect, it } from 'vitest'
import { layersOf } from './regions'

const layer = (name: string, url = `https://a.test/${name}`) => ({ name, type: 'template', url })
const region = (name: null | string, mapLayers: unknown, nid = 1) => ({
  name,
  nid,
  settings: JSON.stringify({ mapLayers }),
})

describe('layersOf', () => {
  it('stacks the regions by name, so the order is the same on every start and on the web', () => {
    const rows = [region('Zillertal', [layer('z')]), region('ötztal', [layer('o')]), region('Allgäu', [layer('a')])]
    expect(layersOf(rows).map(({ name }) => name)).toEqual(['a', 'o', 'z'])
  })

  it('stacks regions of one name by number, whatever order the device returns them in', () => {
    const rows = [region('Tirol', [layer('second')], 2), region('Tirol', [layer('first')], 1)]
    expect(layersOf(rows).map(({ name }) => name)).toEqual(['first', 'second'])
  })

  it('draws a layer two regions hold once, under both names', () => {
    const rows = [
      region('A', [layer('Relief', 'https://a.test/')]),
      region('B', [layer('Schummerung', 'https://a.test/')]),
    ]
    expect(layersOf(rows).map(({ name }) => name)).toEqual(['Relief / Schummerung'])
  })

  it('leaves out what it cannot read and keeps the rest', () => {
    const rows = [
      { name: 'A', nid: 1, settings: null },
      { name: 'B', nid: 1, settings: '{not json' },
      { name: 'C', nid: 1, settings: '[1]' },
      { name: 'D', nid: 1, settings: 'null' },
      region('E', 'nonsense'),
      region(null, [{ name: 'no address' }, layer('Relief')]),
    ]
    expect(layersOf(rows).map(({ name }) => name)).toEqual(['Relief'])
  })
})
