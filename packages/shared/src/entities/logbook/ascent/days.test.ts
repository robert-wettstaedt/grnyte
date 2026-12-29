import { dayCounts, groupByDay } from '#entities/logbook/ascent/days'
import { expect, it } from 'vitest'

const day = (date: number) => Date.UTC(2026, 11, date)
const idsByDay = (ascents: { createdAt?: number; dateTime: number | undefined; id: number }[]) =>
  groupByDay(ascents.map((ascent) => ({ createdAt: 0, ...ascent }))).map((group) => [
    group.day,
    group.ascents.map(({ id }) => id),
  ])

it('puts the newest day first, and on one day the ascent that waits to upload, then the one logged last', () => {
  const logged = [
    { dateTime: day(20), id: 40 },
    { dateTime: day(24), id: 42 },
    { dateTime: day(20), id: -3 },
    { dateTime: day(20), id: 41 },
  ]
  expect(idsByDay(logged)).toEqual([
    [day(24), [42]],
    [day(20), [-3, 41, 40]],
  ])
})

it('orders ascents that wait to upload by when they were logged, as their ids are random', () => {
  const waiting = [
    { createdAt: 1000, dateTime: day(20), id: -5 },
    { createdAt: 3000, dateTime: day(20), id: -40 },
    { createdAt: 2000, dateTime: day(20), id: -1 },
  ]
  expect(idsByDay(waiting)).toEqual([[day(20), [-40, -1, -5]]])
})

it('keeps an ascent logged late under the day it is dated', () => {
  expect(
    idsByDay([
      { dateTime: day(24), id: 1 },
      { dateTime: day(17), id: 2 },
    ]),
  ).toEqual([
    [day(24), [1]],
    [day(17), [2]],
  ])
})

it('leaves out an ascent without a date', () => {
  expect(idsByDay([{ dateTime: undefined, id: 1 }])).toEqual([])
})

it('counts every ascent on its day', () => {
  const days = groupByDay([
    { createdAt: 0, dateTime: day(24), id: 1 },
    { createdAt: 0, dateTime: day(20), id: 2 },
    { createdAt: 0, dateTime: day(24), id: 3 },
  ])
  expect(dayCounts(days)).toEqual(
    new Map([
      [day(20), 1],
      [day(24), 2],
    ]),
  )
})
