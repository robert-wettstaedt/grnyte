import { settle, type Refusal } from '@grnyte/shared/queue/queue'
import { nativeQueueable } from '@grnyte/shared/queue/queueable'
import { readRefusals } from '@grnyte/shared/queue/refusals'
import { usePowerSync, useStatus } from '@powersync/react'
import { usePathname, useRouter } from 'expo-router'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { AccessibilityInfo, ScrollView, StyleSheet, useWindowDimensions } from 'react-native'
import { discarded } from '../../forms/refused/discarded'
import { useKeyboard } from '../../forms/useKeyboard'
import { useShowOnMap } from '../../map/place/places'
import { isForm } from '../../map/place/surface'
import { openPage } from '../../pages/onTab'
import { m } from '../../paraglide/messages'
import type { Locale } from '../../paraglide/runtime'
import { refusalLines } from '../../sync/refusal'
import { Slide } from '../motion/Slide'
import { usePresence } from '../motion/usePresence'
import { CARD_RADIUS } from '../toast/surface'
import { notifyUndo } from '../toast/toaster'
import { openHref } from './openHref'
import { RefusalCard } from './RefusalCard'
import { refusedPlace } from './refusedPlace'

/** The list as `usePresence` takes it: one thing, there or not. */
const THERE = [{ id: 0 }]
const AWAY: typeof THERE = []
/** The tab bar and a toast below the list, which it slides past too. */
const BELOW = 150

/** Every queued write the server refused, over whatever is open but a form, until it is dismissed or discarded. */
export function RefusalNotices({ locale }: { locale: Locale }) {
  const db = usePowerSync()
  const router = useRouter()
  const showOnMap = useShowOnMap()
  const most = useWindowDimensions().height / 2
  const [content, setContent] = useState(0)
  const refusals = useRefusals()
  const away = useSyncExternalStore(discarded.subscribe, discarded.ids)
  useEffect(() => discarded.clear, [])
  // Away while the keyboard is up, which leaves no room for both.
  const typing = useKeyboard() != null
  // It would cover the form's last fields, or its map's buttons.
  const path = usePathname()
  const filling = isForm(path)
  const { drop, present } = usePresence(filling ? AWAY : THERE)
  const shown = refusals.filter(({ id }) => !away.includes(id))
  useAnnounceNew(shown, typing || filling)

  const dismiss = (id: string) =>
    void settle(db, id).catch((cause: unknown) => console.error('[refusals] not dismissed', cause))
  const discard = ({ dependents, id }: Refusal) => {
    discarded.add(id)
    notifyUndo({
      message: dependents == null ? m.queued_discarded() : m.queued_discardedCreate(),
      onClose: (undone) => {
        if (!undone) dismiss(id)
      },
      onUndo: () => discarded.remove(id),
    })
  }

  /** Leads to the form of a refused write, or for a move or merge to the place itself, to see where it is now. */
  const opener = (refusal: Refusal) => {
    const place = refusedPlace(refusal)
    if (place?.startsWith('route-')) {
      const page = `/routes/${place.slice('route-'.length)}`
      // On that page already there is nothing to open. `navigate` would put it in the place of another route's page.
      return path.endsWith(page) ? undefined : () => openPage(page)
    }
    if (place != null) return () => showOnMap(place)
    const form = openHref(refusal)
    return form == null ? undefined : () => router.navigate(form)
  }

  if (shown.length === 0 || typing) return null
  return present.map(({ item, leaving }) => (
    <Slide from={most + BELOW} id={item.id} key={item.id} leaving={leaving} onGone={drop}>
      <ScrollView
        alwaysBounceVertical={false}
        contentContainerStyle={styles.cards}
        onContentSizeChange={(_, size) => setContent(size)}
        style={[content > most ? styles.scrolls : styles.fits, { maxHeight: most }]}
        testID="refusals"
      >
        {shown.map((refusal) => (
          <RefusalCard
            key={`${refusal.id} ${locale}`}
            onDiscard={() => discard(refusal)}
            onDismiss={() => dismiss(refusal.id)}
            onOpen={opener(refusal)}
            refusal={refusal}
          />
        ))}
      </ScrollView>
    </Slide>
  ))
}

/** Reads out the ones that came, once on screen and together: several announcements at once cut each other off. */
function useAnnounceNew(shown: readonly Refusal[], hidden: boolean) {
  const announced = useRef<ReadonlySet<string>>(new Set())
  useEffect(() => {
    if (hidden) return
    const lines = shown.filter(({ id }) => !announced.current.has(id)).flatMap(refusalLines)
    announced.current = new Set(shown.map(({ id }) => id))
    if (lines.length > 0) AccessibilityInfo.announceForAccessibility(lines.join('\n'))
  })
}

/** Read again when one is stored or settled, and after a sync, which may have taken what it names off the device. */
function useRefusals() {
  const db = usePowerSync()
  const syncedAt = useStatus().lastSyncedAt?.getTime()
  const [refusals, setRefusals] = useState<readonly Refusal[]>([])
  useEffect(() => {
    let latest = 0
    const read = async () => {
      const asked = ++latest
      try {
        const next = await readRefusals(db, nativeQueueable)
        // A slower older read must not bring a dismissed one back.
        if (asked === latest) setRefusals((held) => (held.length + next.length === 0 ? held : next))
      } catch (cause) {
        // One still running when the account's database closes fails, and nobody reads it.
        if (asked === latest) console.error('[refusals] unread', cause)
      }
    }
    void read()
    const stop = db.onChange({ onChange: read }, { tables: ['write_outcomes'] })
    return () => {
      latest = -1
      stop()
    }
  }, [db, syncedAt])
  return refusals
}

// A list that fits lets the cards' shadow out; one that scrolls is cut along their corners.
const styles = StyleSheet.create({
  cards: { gap: 8 },
  fits: { flexGrow: 0, overflow: 'visible' },
  scrolls: { borderRadius: CARD_RADIUS, flexGrow: 0, overflow: 'hidden' },
})
