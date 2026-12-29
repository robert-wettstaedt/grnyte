import { expect, it } from 'vitest'
import { openHref } from './openHref'

it.each([
  ['a new ascent', 'ascents.create', '/routes/7/ascents/add', '/routes/7/ascents/add?restore=w1'],
  ['an edit of one', 'ascents.update', '/ascents/9/edit', '/ascents/9/edit?restore=w1'],
  ['an ascent whose route is gone', 'ascents.create', undefined, undefined],
  ['a comment, whose form takes no refusal yet', 'comments.create', '/routes/7/comments', undefined],
])('%s', (_what, name, href, opened) => {
  expect(openHref({ href, id: 'w1', name })).toBe(opened)
})
