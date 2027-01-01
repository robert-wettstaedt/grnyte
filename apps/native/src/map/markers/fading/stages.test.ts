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

  it('fades to the next places on the other layer, and counts the set', () => {
    expect([second.stage, second.turn, second.set, second.before]).toEqual(['ready', 1, 1, first.places])
  })

  it('keeps going when told of the same places again', () => {
    expect(begin(second, second.places, 'light', 16)).toBe(second)
  })

  it('has nothing to fade where nothing in view changed, or the zoom is not known yet', () => {
    expect(begin(first, [block(1)], 'light', 16).stage).toBe('done')
    expect(begin(first, [block(2)], 'light', undefined).stage).toBe('done')
  })

  it('has nothing to fade where only something out of view changed', () => {
    expect(begin(first, [block(2)], 'light', 16, [20, 50, 21, 51])).toMatchObject({ places: [block(2)], stage: 'done' })
  })

  it('goes on with a fade when the next places look the same', () => {
    const moving: Fading = { ...second, stage: 'moving' }
    const places = [block(2)]
    expect(begin(moving, places, 'light', 16)).toEqual({ ...moving, places })
  })

  it('puts a set in the place of one that still waits for its tiles, on the same layer', () => {
    const third = begin(second, [block(3)], 'light', 16)
    expect([third.stage, third.turn, third.set, third.before, third.wide]).toEqual(['ready', 1, 2, first.places, true])
    expect([third.gone.map(({ key }) => key), [...third.fresh.keys()]]).toEqual([['block-1'], ['block-3']])
  })

  it('still waits for its tiles when the set that waited is followed by the one before it', () => {
    const back = begin(second, [block(1)], 'light', 16)
    expect(back).toMatchObject({ set: 2, stage: 'ready', turn: 1, wide: true })
    expect(back.fresh.size + back.gone.length).toBe(0)
  })

  it('takes the other layer once a set has started to fade', () => {
    const moving: Fading = { ...second, stage: 'moving' }
    const third = begin(moving, [block(3)], 'light', 16)
    expect([third.turn, third.before, third.gone.map(({ key }) => key)]).toEqual([0, second.places, ['block-2']])
  })
})

describe('opacityOf', () => {
  it('starts from what was there, and turns it round', () => {
    expect([shown(second, 'gone', 1), shown(second, 'fresh', 1)]).toEqual([1, 0])
    const moving: Fading = { ...second, stage: 'moving' }
    expect([shown(moving, 'gone', 1), shown(moving, 'fresh', 1)]).toEqual([0, 1])
    expect(opacityOf(moving, 'fresh', 1).duration).toBeGreaterThan(0)
  })

  it('keeps what the set before brought in view, in its layer or in the one for good', () => {
    const moving: Fading = { ...second, stage: 'moving' }
    const third = begin(moving, [block(2), block(3)], 'light', 16)
    expect([shown(third, 'fresh', 1), shown(third, 'gone', 1)]).toEqual([1, 0])
    expect([shown(third, 'fresh', 0), shown(third, 'gone', 0)]).toEqual([0, 1])
  })

  it('keeps what came in view after the fade, until each tile draws it for good', () => {
    const done: Fading = { ...second, stage: 'done' }
    expect([shown(done, 'fresh', 1), shown(done, 'fresh', 0), shown(done, 'gone', 1)]).toEqual([1, 1, 0])
    expect(opacityOf(done, 'fresh', 1).duration).toBe(0)
  })
})
