import { expect, it } from 'vitest'
import { isCovered, topOfTab } from './topOfTab'

const stack = (...keys: string[]) => ({ index: keys.length - 1, routes: keys.map((key) => ({ key })) })
const tabs = (index: number) => ({
  index,
  routes: [
    { key: 'explore', state: stack('map', 'route') },
    { key: 'feed', state: stack('list') },
  ],
})
const app = (index: number, ...over: string[]) => ({
  index: over.length,
  routes: [{ key: '(tabs)-1', name: '(tabs)', state: tabs(index) }, ...over.map((key) => ({ key, name: key }))],
})

it('is the page the reader last opened in the tab in front', () => {
  expect(topOfTab(app(0))).toBe('route')
  expect(topOfTab(app(1))).toBe('list')
})

it('stays the same under a form or a page that covers the tabs', () => {
  expect(topOfTab(app(0, 'routes/[id]/edit'))).toBe('route')
})

it('is found below the root the router puts around the app', () => {
  expect(topOfTab({ index: 0, routes: [{ key: 'root', name: '__root', state: app(0) }] })).toBe('route')
})

it('is the last page of a stack that has no index yet, as after a link', () => {
  expect(
    topOfTab({ routes: [{ key: 't', name: '(tabs)', state: { routes: [{ key: 'map' }, { key: 'route' }] } }] }),
  ).toBe('route')
})

it('is nothing without tabs', () => {
  expect(topOfTab({ index: 0, routes: [{ key: 'sign-in', name: 'sign-in' }] })).toBeUndefined()
})

it('knows a form or a page over the tabs', () => {
  expect(isCovered(app(0))).toBe(false)
  expect(isCovered(app(0, 'routes/[id]/edit'))).toBe(true)
  expect(isCovered({ index: 0, routes: [{ key: 'root', name: '__root', state: app(0, 'topo') }] })).toBe(true)
})
