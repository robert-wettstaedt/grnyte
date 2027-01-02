import { conflicts } from '@grnyte/shared/entities/device/mergeFields'
import { MERGE_FIELDS, type MergeKind } from '@grnyte/shared/entities/guidebook/merge/sides'
import { usePowerSync } from '@powersync/react'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { useQueuedSave } from '../forms/actions/useQueuedSave'
import { EditNotice } from '../forms/row/EditNotice'
import { useEditable } from '../forms/row/useEditable'
import { useFormCheck } from '../forms/useFormCheck'
import { m } from '../paraglide/messages'
import { useSignedIn } from '../sync/collections'
import { toaster } from '../ui/toast/toaster'
import { saveMerge, type Choice } from './data/save'
import { mayMerge, READ_SIDE } from './data/side'
import { MergeContext, type Pair } from './MergeContext'
import { useLanding } from './useLanding'

const MISSING = { areas: m.areas_notFound, blocks: m.blocks_notFound, routes: m.routes_notFound }

/** The form that merges an area, a block or a route into another one. It holds what is picked and the save for all its pages. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its reads and save have tests, checked on devices
export function MergeSteps({ kind }: { kind: MergeKind }) {
  const db = usePowerSync()
  const router = useRouter()
  const { account } = useSignedIn()
  const { id } = useLocalSearchParams<{ id: string }>()
  const path = `/${kind}/${id}/merge` as const
  const { row, state } = useEditable(READ_SIDE[kind], id, mayMerge, kind === 'routes' ? 'guidebook' : 'map')
  const [pair, setPair] = useState<Pair>()
  const [gone, setGone] = useState(false)
  const [chosen, setChosen] = useState<Record<string, Choice>>({})
  const landing = useLanding(kind)
  // fallow-ignore-next-line complexity -- CRAP only: no component runner; its save has tests, checked on devices
  const { busy, cancel, refusal, submit } = useQueuedSave(false, async (form, topoLines: string) => {
    if (pair == null) return
    const saved = await saveMerge(db, account, { ...pair, chosen, kind, topoLines }, form)
    // Before the form closes, or the page behind it would say that the source is gone.
    if (!('refusal' in saved)) landing.land(pair, form.isOpen())
    // What is on screen is out of date: only a new pick reads both sides again.
    else if (saved.conflicts?.length && form.isOpen()) router.dismissTo(path)
    return saved
  })
  // Here, not on the last page: the person may have gone back while it waited.
  useFormCheck(undefined, refusal)

  if (state !== 'ready' || row == null || gone)
    return (
      <>
        <Stack.Screen options={{ headerShown: true }} />
        <EditNotice
          denied={m.form_noPermission()}
          missing={MISSING[kind]()}
          onCancel={cancel}
          state={state === 'ready' ? 'missing' : state}
          title={m.merges_confirm()}
        />
      </>
    )
  return (
    <MergeContext
      value={{
        busy,
        cancel,
        choose: (field, side) => setChosen((now) => ({ ...now, [field]: side })),
        chosen,
        gone: (side) => {
          if (side === 'source') return setGone(true)
          // The dialog of a refusal may have said so already.
          if (refusal?.message !== MISSING[kind]()) toaster.create({ title: MISSING[kind](), type: 'error' })
          router.dismissTo(path)
        },
        kind,
        merge: (topoLines) => void submit(topoLines).then(landing.open),
        pair,
        path,
        pick: (picked) => {
          setPair(picked)
          const keys = MERGE_FIELDS[kind].map(({ key }) => key)
          const asked = conflicts(picked.survivor.fields, picked.source.fields, keys)
          setChosen(Object.fromEntries(asked.map((key) => [key, 'survivor'])))
          return asked
        },
        refusal,
        source: row,
      }}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }} />
    </MergeContext>
  )
}
