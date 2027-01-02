import { createRequire, registerHooks } from 'node:module'
import { expect, test } from 'vitest'

// As in `start/links.test.ts`: the router asks them for nothing that decides a change of its state.
// fallow-ignore-next-line code-duplication -- the hooks have to be in the test's own file, before its requires
registerHooks({
  resolve: (name, context, next) =>
    next(name === 'react-native' || name === 'expo-constants' ? 'node:util' : name, context),
})
const require = createRequire(import.meta.url)
const {
  indexNavigationTree,
  reduceNavigationTree,
  resolveOrigin,
} = require('expo-router/build/global-state/reduceNavigationTree.js')
const { BaseRouter } = require('expo-router/build/react-navigation/routers/BaseRouter.js')
const { landOn } = await import('./land')

interface Page {
  key: string
  name: string
  params?: object
  state?: Stack
}
interface Stack {
  index: number
  key: string
  routes: Page[]
  stale: false
}

const stack = (key: string, ...routes: Page[]): Stack => ({ index: routes.length - 1, key, routes, stale: false })
const route = (key: string, id: string, page = 'index'): Page => ({ key, name: `routes/[id]/${page}`, params: { id } })

/** The form over the tabs, with one stack of pages in each tab. */
const app = (explore: Page[], feed: Page[] = []) =>
  stack(
    'root',
    {
      key: 'tabs',
      name: '(tabs)',
      state: {
        ...stack(
          'tabbar',
          { key: 'explore', name: 'explore', state: stack('explore-stack', { key: 'map', name: 'index' }, ...explore) },
          { key: 'feed', name: 'feed', state: stack('feed-stack', { key: 'list', name: 'index' }, ...feed) },
        ),
        index: 0,
      },
    },
    { key: 'form', name: '(modals)', state: stack('form-stack', { key: 'merge', name: 'routes/[id]/merge' }) },
  )

/** What the router makes of the actions. */
function landed(state: Stack) {
  const registry = new Map(
    ['root', 'tabbar', 'explore-stack', 'feed-stack', 'form-stack'].map((key) => [
      key,
      { reduce: BaseRouter({}).getStateForAction },
    ]),
  )
  return landOn(state, ['7', 'uuid-7'], '9').reduce((now, action) => {
    const tree = indexNavigationTree(now)
    const origin = resolveOrigin(tree.rootNode, tree.nodes, registry, undefined)
    const answer = reduceNavigationTree(action, registry, { origin, tree })
    expect(answer.handled).toBe(true)
    return answer.nextState
  }, state)
}

test('the page in front and an earlier one show the survivor, and another route stays', () => {
  const before = app([route('a', '7'), route('b', '3'), route('c', 'uuid-7')])
  expect(landed(before)).toEqual(app([route('a', '9'), route('b', '3'), route('c', '9')]))
})

test('so do the ascents page and a page in another tab', () => {
  const before = app([route('a', '7'), route('b', '7', 'ascents')], [route('c', '7')])
  expect(landed(before)).toEqual(app([route('a', '9'), route('b', '9', 'ascents')], [route('c', '9')]))
})

test('without a page of the source nothing changes', () => {
  expect(landOn(app([route('a', '3')]), ['7', 'uuid-7'], '9')).toEqual([])
})
