import { nameBeside } from '@grnyte/shared/entities/guidebook/merge/sides'
import { Redirect } from 'expo-router'
import { View } from 'react-native'
import { FormBar } from '../../forms/actions/FormBar'
import { FormButton } from '../../forms/actions/FormButton'
import { FormScreen } from '../../forms/FormScreen'
import { m } from '../../paraglide/messages'
import { useGroupColors } from '../../ui/group'
import { ContentNotice } from '../../ui/notice/ContentNotice'
import { readNotice } from '../../ui/notice/readNotice'
import { useCounts } from '../data/useCounts'
import { useMerging } from '../MergeContext'
import { CountRows } from '../parts/CountRows'

/** What the merge does, and the button that does it. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its counts have tests, checked on devices
export function ConfirmStep() {
  const { busy, gone, kind, merge, pair, path, refusal } = useMerging()
  const { page } = useGroupColors()
  const { counts, failed, retry } = useCounts(kind, pair, { busy, refusal }, gone)
  if (pair == null) return <Redirect href={path} />
  const title = m.merges_confirm()
  if (failed)
    return (
      <>
        <FormBar title={title} />
        <View style={{ backgroundColor: page, flex: 1 }}>
          <ContentNotice announce {...readNotice('failed', retry)} />
        </View>
      </>
    )
  const { source, survivor } = pair
  return (
    <FormScreen
      about={
        <CountRows
          counts={counts}
          kind={kind}
          losesLines={kind === 'routes' && source.parentId !== survivor.parentId}
        />
      }
      subtitle={m.merges_confirmBody({ source: nameBeside(source, survivor), survivor: nameBeside(survivor, source) })}
      title={title}
    >
      <FormButton
        busy={busy || counts == null}
        destructive
        label={m.merges_confirm()}
        onPress={() => counts && merge(counts.topoLines)}
        testID="merge"
      />
    </FormScreen>
  )
}
