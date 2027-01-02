import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, vi } from 'vitest'
import { SIGNED_IN_ROUTES } from './routes'

const dismissTo = vi.hoisted(() => vi.fn())
vi.mock('expo-router', () => ({ router: { dismissTo, push: vi.fn() } }))

const { redirectSystemPath } = await import('../app/+native-intent')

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

test('opens the inbox on the feed, where the web has it on its own', () => {
  const paths = ['/notifications', 'rocks.grnyte.app://notifications', 'rocks.grnyte.app:///notifications/?a=1']
  for (const path of paths)
    expect(redirectSystemPath({ initial: true, path })).toMatch(/^\/feed\/notifications(\?a=1)?$/)
  expect(dismissTo).not.toHaveBeenCalled()
  for (const path of paths) {
    dismissTo.mockClear()
    expect(redirectSystemPath({ initial: false, path })).toBeNull()
    expect(dismissTo).toHaveBeenCalledExactlyOnceWith('/feed/notifications', { withAnchor: true })
  }
  expect(redirectSystemPath({ initial: true, path: '/notifications/settings' })).toBe('/notifications/settings')
})

test.each([true, false])('opens a link to a later page of a form at its first one (cold: %s)', (initial) => {
  const open = (path: string) => redirectSystemPath({ initial, path })
  expect(open('rocks.grnyte.app:///routes/7/ascents/add/notes')).toBe('rocks.grnyte.app:///routes/7/ascents/add')
  expect(open('/routes/7/ascents/add/notes/')).toBe('/routes/7/ascents/add')
  expect(open('/routes/7/ascents/add/notes?a=1')).toBe('/routes/7/ascents/add?a=1')
  expect(open('/routes/7/ascents/add')).toBe('/routes/7/ascents/add')
  expect(open('/areas/7/edit/description?a=1')).toBe('/areas/7/edit?a=1')
  expect(open('/areas/7/edit')).toBe('/areas/7/edit')
  expect(open('/ascents/7/edit/notes')).toBe('/ascents/7/edit')
  // Forms to come need no line of their own.
  expect(open('/blocks/2/edit/description')).toBe('/blocks/2/edit')
  for (const page of ['location', 'layers', 'credits']) expect(open(`/blocks/2/edit/${page}`)).toBe('/blocks/2/edit')
  for (const page of ['layers', 'credits']) expect(open(`/blocks/2/location/${page}`)).toBe('/blocks/2/location')
  expect(open('/blocks/2/location')).toBe('/blocks/2/location')
  for (const page of ['path', 'layers', 'credits'])
    expect(open(`/areas/2/parking/edit/${page}`)).toBe('/areas/2/parking/edit')
  for (const page of ['keep', 'confirm']) expect(open(`/routes/2/merge/${page}?a=1`)).toBe('/routes/2/merge?a=1')
  // The router leaves out empty parts.
  expect(open('/areas/7/edit//description')).toBe('/areas/7/edit')
  expect(open('/areas/7/edit/description//')).toBe('/areas/7/edit')
})

test.each([true, false])('opens a link to a route in the tab that shows (cold: %s)', (initial) => {
  const open = (path: string) => redirectSystemPath({ initial, path })
  for (const path of ['/routes/7', 'https://grnyte.example/routes/7/', 'app.dev:///routes/7', 'app.dev://routes/7'])
    expect(open(path)).toBe('/explore/routes/7')
  expect(open('/routes/7/ascents?ascent=3')).toBe('/explore/routes/7/ascents?ascent=3')
  // A form stands over the tabs, not on one.
  expect(open('/routes/7/edit')).toBe('/routes/7/edit')
  expect(open('/routes/7/edit/tags')).toBe('/routes/7/edit')
})

test.each([true, false])('opens a link to a climber in the tab that shows (cold: %s)', (initial) => {
  const open = (path: string) => redirectSystemPath({ initial, path })
  for (const path of ['/users/7', 'https://grnyte.example/users/7/', 'app.dev:///users/7', 'app.dev://users/7'])
    expect(open(path)).toBe('/explore/users/7')
  expect(open('/users/7/list/open-projects')).toBe('/explore/users/7/list/open-projects')
  // Only the pages there are: the PWA's other pages of a user have none here.
  expect(open('/users/7/edit')).toBe('/users/7/edit')
  expect(open('/users')).toBe('/users')
})

test.each([true, false])('opens a link to a region on its page in the Profile tab (cold: %s)', (initial) => {
  const open = (path: string) => redirectSystemPath({ initial, path })
  for (const path of ['/regions/7', 'app.dev:///regions/7/', 'app.dev://regions/7'])
    expect(open(path)).toBe('/profile/regions/7')
  // Only a region's own page: the PWA's other region pages have none here.
  expect(open('/regions/7/name')).toBe('/regions/7/name')
  expect(open('/regions')).toBe('/regions')
})
