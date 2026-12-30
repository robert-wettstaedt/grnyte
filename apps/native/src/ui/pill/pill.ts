import type { IconName } from '@grnyte/shared/theme/icons'

// The web's values (`apps/web/src/lib/components/status/pill/PillHost.svelte`): a fast answer shows nothing, and
// one wait after another does not blink.
const SHOW_DELAY_MS = 250
const HIDE_LINGER_MS = 200

/** From strongest to weakest. */
const RANK = ['action', 'status', 'dismiss', 'syncing'] as const

/** What a screen can put in its pill: an action, a status of its own, a state with a control that ends it, or "Loading…". */
export type PillOffer =
  | {
      /** What a screen reader hears: the short label lacks the context the icon gives. */
      announcement: string
      dismissLabel: string
      icon: IconName
      kind: 'dismiss'
      label: string
      onDismiss: () => void
    }
  | { icon: IconName; kind: 'action'; label: string; onPress: () => void }
  | { kind: 'status'; label: string }
  | {
      kind: 'syncing'
      /** Shows without the delay: what follows keeps JavaScript busy, and the timer would end after it. */
      now?: true
    }

export function createPill() {
  const offers = new Map<string, PillOffer>()
  const listeners = new Set<() => void>()
  let shown: PillOffer | undefined
  let items: readonly { id: number; offer: PillOffer }[] = []
  let timer: ReturnType<typeof setTimeout> | undefined
  /** What the timer waits for, so that a change of offer does not start it over. */
  let waiting: 'hide' | 'show' | undefined

  const strongest = () => {
    const offered = [...offers.values()]
    return RANK.map((kind) => offered.find((offer) => offer.kind === kind)).find((offer) => offer != null)
  }

  const hurried = () => [...offers.values()].some((offer) => offer.kind === 'syncing' && offer.now)

  const show = (next: PillOffer | undefined) => {
    wait(undefined)
    if (next === shown) return
    shown = next
    items = next == null ? [] : [{ id: 0, offer: next }]
    for (const listener of listeners) listener()
  }

  const wait = (next: 'hide' | 'show' | undefined) => {
    if (next === waiting) return
    clearTimeout(timer)
    waiting = next
    if (next != null) timer = setTimeout(() => show(strongest()), next === 'show' ? SHOW_DELAY_MS : HIDE_LINGER_MS)
  }

  return {
    /** What is on screen, one at most. The same list until it changes, which `usePresence` needs. */
    items: () => items,
    /** Sets what `key` offers, or withdraws it. */
    offer: (key: string, offer: PillOffer | undefined) => {
      if (offer == null) offers.delete(key)
      else offers.set(key, offer)

      const wanted = strongest()
      if (wanted != null) {
        if (shown != null || wanted.kind === 'action' || wanted.kind === 'dismiss' || hurried()) show(wanted)
        else wait('show')
      } else if (shown == null) {
        wait(undefined)
      } else if (waiting !== 'hide') {
        show(inert(shown))
        wait('hide')
      }
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
  }
}

/** A withdrawn offer on its way out does nothing when pressed. */
function inert(offer: PillOffer): PillOffer {
  if (offer.kind === 'action') return { ...offer, onPress: () => {} }
  if (offer.kind === 'dismiss') return { ...offer, onDismiss: () => {} }
  return offer
}
