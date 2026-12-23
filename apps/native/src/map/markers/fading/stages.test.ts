import { describe, expect, it } from 'vitest'
import type { Place } from '../places/places'
import { begin, opacityOf, type Fading } from './stages'

const block = (id: number): Place => ({
  at: [10, 50],
  count: 3,
  grades: new Map(),
  id,
  key: `block-${id}`,
  kind: 'block',
  name: `Block ${id}`,
  room: 14,
  text: '3',
  zooms: { fullFrom: 14, previewFrom: 11 },
})

const first = begin(undefined, [block(1)], 'light', 16)
const second = begin(first, [block(2)], 'light', 16)
const shown = (fading: Fading, part: 'fresh' | 'gone', of: 0 | 1) => opacityOf(fading, part, of).opacity

describe('begin', () => {
  it('shows the first places at once', () => {
    expect(first.stage).toBe('done')
  })

  it('fades to the next places on the other layer', () => {
    expect([second.stage, second.turn, second.cut]).toEqual(['ready', 1, false])
  })

  it('keeps going when told of the same places again', () => {
    expect(begin(second, second.places, 'light', 16)).toBe(second)
  })

  it('has nothing to fade where nothing in view changed, or the zoom is not known yet', () => {
    expect(begin(first, [block(1)], 'light', 16).stage).toBe('done')
    expect(begin(first, [block(2)], 'light', undefined).stage).toBe('done')
  })

  it('goes on with a fade when the next places look the same', () => {
    const moving: Fading = { ...second, stage: 'moving' }
    const places = [block(2)]
    expect(begin(moving, places, 'light', 16)).toEqual({ ...moving, places })
  })

  it('says so when it cuts a fade short', () => {
    expect(begin(second, [block(1)], 'light', 16).cut).toBe(true)
  })
})

describe('opacityOf', () => {
  it('starts from what was there, and turns it round', () => {
    expect([shown(second, 'gone', 1), shown(second, 'fresh', 1)]).toEqual([1, 0])
    const moving: Fading = { ...second, stage: 'moving' }
    expect([shown(moving, 'gone', 1), shown(moving, 'fresh', 1)]).toEqual([0, 1])
    expect(opacityOf(moving, 'fresh', 1).duration).toBeGreaterThan(0)
  })

  it('keeps what a cut fade brought in view', () => {
    const third = begin(second, [block(2), block(3)], 'light', 16)
    expect(shown(third, 'fresh', 1)).toBe(1)
    expect(shown(second, 'fresh', 0)).toBe(0)
  })

  it('leaves the map to its own layers in the end', () => {
    const done: Fading = { ...second, cut: true, stage: 'done' }
    expect([shown(done, 'fresh', 1), shown(done, 'fresh', 0), shown(done, 'gone', 1)]).toEqual([0, 0, 0])
  })
})
