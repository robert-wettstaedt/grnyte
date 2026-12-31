import { canEditBlock } from '@grnyte/shared/entities/guidebook/block/permissions'
import { usePowerSync, useQuery } from '@powersync/react'
import { useLocalSearchParams } from 'expo-router'
import { useRef, useState } from 'react'
import { View } from 'react-native'
import { FormBar } from '../../forms/actions/FormBar'
import { useQueuedSave } from '../../forms/actions/useQueuedSave'
import { spotAt, type Spot } from '../../forms/edit/edited'
import { EditNotice } from '../../forms/row/EditNotice'
import { useEditable } from '../../forms/row/useEditable'
import { useFormCheck } from '../../forms/useFormCheck'
import { LoadingScreen } from '../../loading/screen/LoadingScreen'
import { useDelayedTrue } from '../../loading/waiting/useDelayedTrue'
import { WaitingIndicator } from '../../loading/waiting/WaitingIndicator'
import { m } from '../../paraglide/messages'
import { useSignedIn } from '../../sync/collections'
import { useTheme } from '../../theme/useTheme'
import { notify } from '../../ui/confirm/confirm'
import { blockQuery, pinOf, readLocatedBlock, valuesOf, type BlockRow } from './device/editedBlock'
import { saveBlock } from './device/saveBlock'
import { LocationMap } from './location/LocationMap'

/** "Move on the map": the form's map as a page of its own, whose Done saves the spot. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its read and save have tests, checked on devices
export function BlockMove() {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { row, state } = useEditable(readLocatedBlock, id, canEditBlock)
  const [sql, parameters] = blockQuery(id)
  const live = useQuery<BlockRow>(sql, parameters).data[0]
  const [moved, setMoved] = useState(false)
  const picked = useRef<Spot>(undefined)
  /** Someone else changed the location: the next save replaces what the device has by then. */
  const [refused, setRefused] = useState(false)
  const opened = row == null ? null : (pinOf(row) ?? null)
  const now = live == null ? undefined : pinOf(live)
  const replaced = refused && now !== undefined ? now : opened
  const { busy, cancel, refusal, submit } = useQueuedSave(
    moved,
    // fallow-ignore-next-line complexity -- CRAP only: no component runner; its save has tests, checked on devices
    async (form) => {
      if (row == null || picked.current == null) return
      const { lat, long } = picked.current
      // The mark stays what it is, also one that someone else has set meanwhile.
      const pin = spotAt(lat, long, replaced?.estimated ?? false)
      const values = { ...valuesOf(row), pin }
      return saveBlock(db, { account, id, values, was: { pin: replaced } }, form)
    },
    () => {
      setRefused(true)
      void notify({ action: m.common_ok(), title: m.queued_conflictSomeoneEditing() })
    },
  )
  // Shows a refusal: no field here has its name.
  useFormCheck(undefined, refusal)
  const { fill } = useTheme()
  const indicator = useDelayedTrue(state === 'waiting', 500)
  const slow = useDelayedTrue(state === 'waiting', 10_000)
  if (state === 'waiting')
    return (
      <LoadingScreen shown={indicator}>
        <View style={{ backgroundColor: fill, flex: 1 }} />
        <FormBar
          indicator={<WaitingIndicator slow={slow} visible={indicator} />}
          onCancel={cancel}
          title={m.blocks_add_setLocationTitle()}
          waiting
        />
      </LoadingScreen>
    )
  if (state !== 'ready')
    return (
      <EditNotice
        missing={m.blocks_notFound()}
        onCancel={cancel}
        state={state}
        title={m.blocks_add_setLocationTitle()}
      />
    )
  return (
    <LocationMap
      at={opened}
      busy={busy}
      moved={moved}
      onCancel={cancel}
      onDone={(spot) => {
        if (spot == null) return cancel()
        picked.current = spot
        void submit()
      }}
      onMoved={() => setMoved(true)}
      path="location"
    />
  )
}
