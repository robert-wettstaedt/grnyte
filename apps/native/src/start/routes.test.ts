import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { redirectSystemPath } from '../app/+native-intent'
import { SIGNED_IN_ROUTES } from './routes'

const app = join(import.meta.dirname, '..', 'app')

/** A folder with a layout is one route, any other file is a route of its own. */
const routesIn = (folder: string): string[] =>
  readdirSync(join(app, folder), { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name)
    if (!entry.isDirectory()) return entry.name.startsWith('_layout') ? [] : [path.replace(/(\.\w+)?\.tsx?$/, '')]
    return readdirSync(join(app, path)).some((file) => file.startsWith('_layout')) ? [path] : routesIn(path)
  })

test('every route at the root is shut while nobody is signed in', () => {
  expect(existsSync(join(app, 'signed-out', '_layout.tsx'))).toBe(true)
  const routes = routesIn('.').filter((route) => route !== 'signed-out' && route !== '+native-intent')
  expect(SIGNED_IN_ROUTES.toSorted()).toEqual([...new Set(routes)].toSorted())
})

test('a link to the sign-in pages or to no page starts the app as any launch does, and does nothing in the running app', () => {
  for (const path of [
    'rocks.grnyte.dev:///signed-out/forgot',
    'rocks.grnyte.dev://signed-out',
    'rocks.grnyte.dev:signed-out/forgot',
    '/signed-out?a=1',
  ]) {
    expect(redirectSystemPath({ initial: true, path })).toBe('/')
    expect(redirectSystemPath({ initial: false, path })).toBeNull()
  }
  for (const path of ['/', 'rocks.grnyte.dev://', 'rocks.grnyte.dev:///', 'rocks.grnyte.dev:///?a=1']) {
    expect(redirectSystemPath({ initial: true, path })).toBe(path)
    expect(redirectSystemPath({ initial: false, path })).toBeNull()
  }
  for (const path of ['/areas/1', '/signed-outing', 'rocks.grnyte.dev:///map-filter'])
    expect(redirectSystemPath({ initial: false, path })).toBe(path)
})

test.each([true, false])('opens a link to a later page of a form at its first one (cold: %s)', (initial) => {
  const open = (path: string) => redirectSystemPath({ initial, path })
  expect(open('rocks.grnyte.app:///routes/7/ascents/add/notes')).toBe('rocks.grnyte.app:///routes/7/ascents/add')
  expect(open('/routes/7/ascents/add/notes/')).toBe('/routes/7/ascents/add')
  expect(open('/routes/7/ascents/add/notes?a=1')).toBe('/routes/7/ascents/add?a=1')
  expect(open('/routes/7/ascents/add')).toBe('/routes/7/ascents/add')
})
