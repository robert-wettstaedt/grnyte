import { router, type Href } from 'expo-router'
import { TABS } from '../shell/tabs'

const NAMES: readonly string[] = TABS.map(({ name }) => name)

/** On a cold start that is Explore. */
let shown = 'explore'

/** Told the router's segments: a screen over the tabs keeps the tab below it. */
export function showSegments(segments: readonly string[]): void {
  if (segments[0] === '(tabs)' && NAMES.includes(segments[1])) shown = segments[1]
}

/** A page's path in the app: the web's path under the tab that shows, where a pushed page keeps the bar. */
export const onTab = (path: string) => `/${shown}${path}`

/** Pushes a page of the web's paths, such as `/routes/12/ascents`, on the tab that shows. */
export const openPage = (path: string) => router.push(onTab(path) as Href)
