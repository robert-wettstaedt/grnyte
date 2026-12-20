import { describe, expect, it } from 'vitest'
import type { RouteAscent } from '../model/dto'
import { splitAscents } from './list'

const DAY = Date.UTC(2026, 11, 20)
const ascent = (id: number, dateTime = DAY): RouteAscent => ({ createdBy: 7, dateTime, id }) as RouteAscent

describe('splitAscents', () => {
  it('puts the later of two same-day ascents first: one waiting to upload, then the higher id', () => {
    const { mine } = splitAscents([ascent(40), ascent(-3), ascent(41), ascent(90, DAY - 86_400_000)], 7)
    expect(mine.map((a) => a.id)).toEqual([-3, 41, 40, 90])
  })
})
