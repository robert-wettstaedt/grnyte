import { useEffect, useId, useSyncExternalStore, type ComponentProps } from 'react'
import type { SiblingPill } from '../siblings/SiblingPill'

type Content = Pick<ComponentProps<typeof SiblingPill>, 'action' | 'nav' | 'onStep'>

let content: Content | undefined
let holder: string | undefined
const listeners = new Set<() => void>()

function hold(by: string | undefined, next = content) {
  content = next
  holder = by
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** What a page gave to the tab bar last: it stays while the bar goes. Not state of the accessory: iOS mounts that twice,
 *  once for each of its places. */
export const useContent = () => useSyncExternalStore(subscribe, () => content)

/** Whether the page in front has a sibling bar in the tab bar's place: on it on iOS, instead of it on Android. */
export const useIsHeld = () => useSyncExternalStore(subscribe, () => holder != null)

/** Gives a page's steps and its action to the tab bar for as long as `shown`. */
export function useHold(shown: boolean, { action, nav, onStep }: Content) {
  const by = useId()
  useEffect(() => {
    if (shown) hold(by, { action, nav, onStep })
  }, [action, by, nav, onStep, shown])
  useEffect(() => {
    // The next page may have taken it already.
    if (shown) return () => void (holder === by && hold(undefined))
  }, [by, shown])
}
