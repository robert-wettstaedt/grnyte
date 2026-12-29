import { splitAscents } from '#entities/logbook/ascent/list'
import { describe, expect, it } from 'vitest'

const DAY = Date.UTC(2026, 11, 20)
const ascent = (id: number, dateTime = DAY, createdBy = 7) => ({ createdAt: 0, createdBy, dateTime, id })

describe('splitAscents', () => {
  it('puts the later of two same-day ascents first: one waiting to upload, then the higher id', () => {
    const { mine } = splitAscents([ascent(40), ascent(-3), ascent(41), ascent(90, DAY - 86_400_000)], 7)
    expect(mine.map((a) => a.id)).toEqual([-3, 41, 40, 90])
  })

  it('keeps the reader apart from everyone else, and nobody apart while signed out', () => {
    const all = [ascent(1), ascent(2, DAY, 8)]
    expect(splitAscents(all, 7).community.map((a) => a.id)).toEqual([2])
    expect(splitAscents(all, undefined).mine).toEqual([])
  })
})
