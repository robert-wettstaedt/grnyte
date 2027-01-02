import { describe, expect, it } from 'vitest'
import { regionChoice } from './regionChoice'

const HARZ = { name: 'Harz', nid: 1 }
const PFALZ = { name: 'Pfalz', nid: 2 }
const edit = (regionFk: number) => ({ permissions: ['region.edit'], regionFk })
const read = (regionFk: number) => ({ permissions: ['region.read'], regionFk })

describe('regionChoice', () => {
  it('names the only region the reader can add in, without a menu', () => {
    expect(regionChoice([HARZ, PFALZ], [edit(1), read(2)], undefined)).toEqual({
      line: 'Harz',
      options: [HARZ],
      preselected: 1,
    })
  })

  it('names it too when the link asks for it', () => {
    expect(regionChoice([HARZ], [edit(1)], 1)).toMatchObject({ line: 'Harz', preselected: 1 })
  })

  it('preselects the region of the link among several, with the menu', () => {
    expect(regionChoice([HARZ, PFALZ], [edit(1), edit(2)], 2)).toEqual({
      line: undefined,
      options: [HARZ, PFALZ],
      preselected: 2,
    })
  })

  it('preselects none among several without a link', () => {
    expect(regionChoice([HARZ, PFALZ], [edit(1), edit(2)], undefined)).toMatchObject({
      line: undefined,
      preselected: undefined,
    })
  })

  it('preselects none and shows the menu when the link names a region outside the list', () => {
    expect(regionChoice([HARZ, PFALZ], [edit(1), read(2)], 2)).toEqual({
      line: undefined,
      options: [HARZ],
      preselected: undefined,
    })
  })

  it('has no option where the reader can add nowhere', () => {
    expect(regionChoice([HARZ], [read(1)], undefined)).toEqual({ line: undefined, options: [], preselected: undefined })
  })
})
