import type { FirstAscensionistGroup } from '@grnyte/shared/entities/guidebook/firstAscensionist/group'
import { isParsedFilterActive } from '@grnyte/shared/map/explore/filter'
import { expect, test } from 'vitest'
import { NO_FILTER } from '../state'
import { chosenCount, isChosen, routesLeft, toggleClimber, toggleTag, withAscents, withMedia, withRating } from './edit'

const climber = (name: string, ids: number[]) => ({ ids, name }) as FirstAscensionistGroup

test('"any" clears a rating and an ascent status', () => {
  const rated = withRating(NO_FILTER, 2)
  expect(rated.filter.minRating).toBe(2)
  expect(isParsedFilterActive(withRating(rated, 'any'))).toBe(false)

  const todo = withAscents(NO_FILTER, 'todo')
  expect(todo.ascentStatus).toBe('todo')
  expect(isParsedFilterActive(withAscents(todo, 'any'))).toBe(false)
})

test('a switch turned off is no filter', () => {
  const on = withMedia(NO_FILTER, 'hasTopo', true)
  expect(on.filter.hasTopo).toBe(true)
  expect(isParsedFilterActive(withMedia(on, 'hasTopo', false))).toBe(false)
})

test('one choice leaves the others alone', () => {
  const both = withRating(withMedia(toggleTag(NO_FILTER, 'slab'), 'hasBeta', true), 3)
  expect(both.filter).toEqual({ hasBeta: true, minRating: 3, tags: ['slab'] })
})

test('tags are chosen and removed, and an emptied list is no filter', () => {
  const two = toggleTag(toggleTag(NO_FILTER, 'slab'), 'roof')
  expect(two.filter.tags).toEqual(['slab', 'roof'])
  expect(toggleTag(two, 'slab').filter.tags).toEqual(['roof'])
  expect(isParsedFilterActive(toggleTag(toggleTag(two, 'slab'), 'roof'))).toBe(false)
})

test('a climber with a row in two regions is chosen, counted and removed as one', () => {
  const [ada, bo] = [climber('Ada', [1, 7]), climber('Bo', [2])]
  const chosen = toggleClimber(toggleClimber(NO_FILTER, ada), bo)
  expect(chosen.filter.firstAscensionists).toEqual([1, 7, 2])
  expect(chosenCount(chosen, [ada, bo, climber('Cy', [3])])).toBe(2)

  const without = toggleClimber(chosen, ada)
  expect(without.filter.firstAscensionists).toEqual([2])
  expect(isChosen(without, ada)).toBe(false)
  expect(isParsedFilterActive(toggleClimber(without, bo))).toBe(false)
})

test('the routes left are those in the range, and a route without a grade only counts without one', () => {
  // Grades 1 to 3 hold 2, 5 and 7 routes; one more has no grade.
  const totals = {
    countByGrade: new Map([
      [1, 2],
      [2, 5],
      [3, 7],
    ]),
    total: 15,
  }
  expect(routesLeft(totals, {})).toBe(15)
  expect(routesLeft(totals, { minGrade: 2 })).toBe(12)
  expect(routesLeft(totals, { maxGrade: 2 })).toBe(7)
  expect(routesLeft(totals, { maxGrade: 2, minGrade: 2 })).toBe(5)
})
