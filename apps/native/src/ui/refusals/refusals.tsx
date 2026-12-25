import { settle, type Refusal } from '@grnyte/shared/queue/queue'
import { sharedQueueable } from '@grnyte/shared/queue/queueable'
import { readRefusals } from '@grnyte/shared/queue/refusals'
import { usePowerSync, useStatus } from '@powersync/react'
import { useSegments } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, AppState, Keyboard, ScrollView, Share, StyleSheet, useWindowDimensions } from 'react-native'
import { m } from '../../paraglide/messages'
import type { Locale } from '../../paraglide/runtime'
import { refusalLines } from '../../sync/refusal'
import { Slide } from '../motion/Slide'
import { CARD_RADIUS } from '../toast/surface'
import { notifyUndo, toaster } from '../toast/toaster'
import { RefusalCard } from './RefusalCard'

const stays = () => {}

/** Every queued write the server refused, over whatever is open but a form, until it is dismissed or discarded. */
export function RefusalNotices({ locale }: { locale: Locale }) {
  const db = usePowerSync()
  const most = useWindowDimensions().height / 2
  const [content, setContent] = useState(0)
  const refusals = useRefusals()
  /** Hidden while their Undo toast is up. */
  const [discarded, setDiscarded] = useState<readonly string[]>([])
  const undos = useRef<number[]>([])
  const [sharing, setSharing] = useSharing()
  const typing = useKeyboardOpen()
  // It would cover the form's last fields.
  const filling = useSegments()[0] === '(modals)'
  // Away while the keyboard is up, which leaves no room for both, and under the share sheet, which iOS draws below it.
  const hidden = sharing || typing || filling
  const shown = refusals.filter(({ id }) => !discarded.includes(id))
  useAnnounceNew(shown, hidden)

  const dismiss = (id: string) =>
    void settle(db, id).catch((cause: unknown) => console.error('[refusals] not dismissed', cause))
  const discard = ({ dependents, id }: Refusal) => {
    setDiscarded((ids) => [...ids, id])
    const toast = notifyUndo({
      message: dependents == null ? m.queued_discarded() : m.queued_discardedCreate(),
      onClose: (undone) => {
        if (!undone) dismiss(id)
      },
      onUndo: () => setDiscarded((ids) => ids.filter((other) => other !== id)),
    })
    undos.current.push(toast)
  }
  const share = (message: string) => {
    // An Undo left open would lie over the share sheet, on top of its Copy.
    undos.current.forEach(toaster.dismiss)
    undos.current = []
    setSharing(true)
    void Share.share({ message })
      .catch((cause: unknown) => console.error('[refusals] not shared', cause))
      .finally(() => setSharing(false))
  }

  if (shown.length === 0 || hidden) return null
  return (
    <Slide from={400} id={0} leaving={false} onGone={stays}>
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
            onShare={share}
            refusal={refusal}
          />
        ))}
      </ScrollView>
    </Slide>
  )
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

function useKeyboardOpen() {
  const [open, setOpen] = useState(() => Keyboard.isVisible())
  useEffect(() => {
    // Android tells only once it is done.
    const [show, hide] =
      process.env.EXPO_OS === 'ios'
        ? (['keyboardWillShow', 'keyboardWillHide'] as const)
        : (['keyboardDidShow', 'keyboardDidHide'] as const)
    const opens = Keyboard.addListener(show, () => setOpen(true))
    const closes = Keyboard.addListener(hide, () => setOpen(false))
    return () => {
      opens.remove()
      closes.remove()
    }
  }, [])
  return open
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
        const next = await readRefusals(db, sharedQueueable)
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

/** iOS answers nothing for an activity that was picked and then left, so coming back to the app ends it too. */
function useSharing() {
  const [sharing, setSharing] = useState(false)
  useEffect(() => {
    const back = AppState.addEventListener('change', (state) => {
      if (state === 'active') setSharing(false)
    })
    return () => back.remove()
  }, [])
  return [sharing, setSharing] as const
}

// A list that fits lets the cards' shadow out; one that scrolls is cut along their corners.
const styles = StyleSheet.create({
  cards: { gap: 8 },
  fits: { flexGrow: 0, overflow: 'visible' },
  scrolls: { borderRadius: CARD_RADIUS, flexGrow: 0, overflow: 'hidden' },
})
