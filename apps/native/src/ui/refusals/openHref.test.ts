import { formError } from '@grnyte/shared/forms/formError'
import { expect, it } from 'vitest'
import { openHref } from './openHref'

it.each([
  ['a new ascent', 'ascents.create', '/routes/7/ascents/add', '/routes/7/ascents/add?restore=w1'],
  ['an edit of one', 'ascents.update', '/ascents/9/edit', '/ascents/9/edit?restore=w1'],
  ['an ascent whose route is gone', 'ascents.create', undefined, undefined],
  ['an edit of an area', 'areas.update', '/areas/7/edit', '/areas/7/edit?restore=w1'],
  ['an edit of a block', 'blocks.update', '/blocks/7/edit', '/blocks/7/edit?restore=w1'],
  ['an edit of a route', 'routes.update', '/routes/7/edit', '/routes/7/edit?restore=w1'],
  ['an edit of a block that is gone', 'blocks.update', undefined, undefined],
  ['a new area under its parent', 'areas.create', '/areas/7/add', '/areas/7/add?restore=w1'],
  ['a new area at the top of a region', 'areas.create', '/areas/add?regionFk=3', '/areas/add?regionFk=3&restore=w1'],
  ['a new area whose parent is gone', 'areas.create', undefined, undefined],
  ['a comment, whose form takes no refusal yet', 'comments.create', '/routes/7/comments', undefined],
])('%s', (_what, name, href, opened) => {
  expect(openHref({ href, id: 'w1', message: 'Nope.', name })).toBe(opened)
})

it.each(['form_noPermission', formError('form_noPermission')])('opens no edit that is not allowed: %s', (message) => {
  expect(openHref({ href: '/routes/7/edit', id: 'w1', message, name: 'routes.update' })).toBeUndefined()
  // The form of a new ascent asks for no right.
  expect(openHref({ href: '/routes/7/ascents/add', id: 'w1', message, name: 'ascents.create' })).toBeDefined()
})

it('opens no new area that was refused for its parent or for a missing right', () => {
  const area = { href: '/areas/add?regionFk=3', id: 'w1', message: 'Nope.', name: 'areas.create' }
  expect(openHref({ ...area, field: 'parentFk' })).toBeUndefined()
  expect(openHref({ ...area, message: 'form_noPermission' })).toBeUndefined()
  expect(openHref({ ...area, field: 'name' })).toBe('/areas/add?regionFk=3&restore=w1')
})
