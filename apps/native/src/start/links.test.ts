import { readdirSync, readFileSync } from 'node:fs'
import { createRequire, registerHooks } from 'node:module'
import { join } from 'node:path'
import { expect, test } from 'vitest'

const app = join(import.meta.dirname, '..', 'app')

// Any module without their names does: the router asks them for nothing that decides the pages of a start.
registerHooks({
  resolve: (name, context, next) =>
    next(name === 'react-native' || name === 'expo-constants' ? 'node:util' : name, context),
})
const require = createRequire(import.meta.url)
const { INTERNAL_SLOT_NAME } = require('expo-router/build/constants.js')
const { getStateFromPath } = require('expo-router/build/fork/getStateFromPath.js')
const { getReactNavigationConfig } = require('expo-router/build/getReactNavigationConfig.js')
const { getRoutes } = require('expo-router/build/getRoutesCore.js')
const { createSeededRootState } = require('expo-router/build/global-state/createSeededNavigationState.js')

type State = { index: number; routes: { name: string; state?: State }[] }

/** Reads the anchor from the file's text: the layouts themselves need a device to load. */
const load = (file: string) => {
  const anchor = /unstable_settings = \{ anchor: '(.+)' \}/.exec(readFileSync(join(app, file), 'utf8'))?.[1]
  return { default: () => null, ...(anchor != null && { unstable_settings: { anchor } }) }
}

/** The pages of a cold start on `path`, bottom to top, the open one marked. */
function start(path: string, platform: 'android' | 'ios') {
  const files = readdirSync(app, { encoding: 'utf8', recursive: true }).filter((file) => file.endsWith('.tsx'))
  const context = Object.assign(load, { keys: () => files.map((file) => `./${file}`) })
  const root = getRoutes(context, { ignoreEntryPoints: true, platform, skipGenerated: true })
  const { screens } = getReactNavigationConfig(root, true)
  const config = { screens: { [INTERNAL_SLOT_NAME]: { path: '', screens } } }
  const show = ({ index, routes }: State): string[] =>
    routes.map(({ name, state }, at) => (at === index ? '*' : '') + name + (state ? `(${show(state).join(' ')})` : ''))
  return show(createSeededRootState(getStateFromPath(path, config), root).routes[0].state)
}

test.each(['android', 'ios'] as const)('a page opened by a link has a page behind it on %s', (platform) => {
  const explore = '(tabs)(*explore(*index))'
  expect(start('/media/1', platform)).toEqual([explore, '*media/[id]'])
  expect(start('/blocks/1/topos/2', platform)).toEqual([explore, '*blocks/[id]/topos/[topoId]'])
  expect(start('/routes/7/ascents/add', platform)).toEqual([explore, '*(modals)(*routes/[id]/ascents/add(*index))'])
  expect(start('/areas/7/edit', platform)).toEqual([explore, '*(modals)(*areas/[id]/edit(*index))'])
  expect(start('/blocks/7/edit', platform)).toEqual([explore, '*(modals)(*blocks/[id]/edit(*index))'])
  expect(start('/blocks/7/location', platform)).toEqual([explore, '*blocks/[id]/location(*index)'])
  expect(start('/areas/7/parking/edit', platform)).toEqual([explore, '*areas/[id]/parking/edit(*index)'])
  expect(start('/routes/7/edit', platform)).toEqual([explore, '*(modals)(*routes/[id]/edit(*index))'])
  for (const kind of ['areas', 'blocks', 'routes'])
    expect(start(`/${kind}/7/move`, platform)).toEqual([explore, `*(modals)(*${kind}/[id]/move)`])
  expect(start('/ascents/7/edit', platform)).toEqual([explore, '*(modals)(*ascents/[id]/edit(*index))'])
  for (const kind of ['areas', 'blocks', 'routes'])
    expect(start(`/${kind}/7/merge`, platform)).toEqual([explore, `*(modals)(*${kind}/[id]/merge(*index))`])
  expect(start('/map-credits', platform)).toEqual([explore, '*map-credits(*index)'])
  expect(start('/nowhere', platform)).toEqual([explore, '*+not-found'])
  expect(start('/profile/settings', platform)).toEqual(['*(tabs)(explore(*index) *profile(index *settings))'])
  expect(start('/profile/list/favorites', platform)).toEqual([
    '*(tabs)(explore(*index) *profile(index *list/favorites))',
  ])
  expect(start('/profile/list/first-ascents', platform)).toEqual([
    '*(tabs)(explore(*index) *profile(index *list/first-ascents))',
  ])
  expect(start('/profile/regions/1', platform)).toEqual(['*(tabs)(explore(*index) *profile(index *regions/[id]))'])
  expect(start('/profile/list/open-projects', platform)).toEqual([
    '*(tabs)(explore(*index) *profile(index *list/open-projects))',
  ])
  expect(start('/profile/list/completed-projects', platform)).toEqual([
    '*(tabs)(explore(*index) *profile(index *list/completed-projects))',
  ])
  expect(start('/feed/1', platform)).toEqual(['*(tabs)(explore(*index) *feed(index *[id]))'])
  expect(start('/feed/notifications', platform)).toEqual(['*(tabs)(explore(*index) *feed(index *notifications))'])
  expect(start('/feed/routes/7', platform)).toEqual(['*(tabs)(explore(*index) *feed(index *routes/[id]/index))'])
  expect(start('/feed/users/7', platform)).toEqual(['*(tabs)(explore(*index) *feed(index *users/[id]/index))'])
  expect(start('/profile/users/7/list/open-projects', platform)).toEqual([
    '*(tabs)(explore(*index) *profile(index *users/[id]/list/open-projects))',
  ])
  expect(start('/explore/place', platform)).toEqual(['*(tabs)(*explore(index *place))'])
})

test.each(['android', 'ios'] as const)('a start without a link has the tabs under the empty page on %s', (platform) => {
  expect(start('/', platform)).toEqual(['(tabs)(*explore(*index))', '*index'])
})
