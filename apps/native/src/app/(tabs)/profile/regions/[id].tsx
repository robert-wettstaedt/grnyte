import { Stack, useIsFocused, useLocalSearchParams } from 'expo-router'
import { useTimeAgo } from '../../../../i18n/ago'
import { SheetForm } from '../../../../map/sheet/SheetForm'
import { RegionForm } from '../../../../regions/RegionForm'
import { useRegion } from '../../../../regions/useRegion'
import { useBarInset } from '../../../../shell/barInset'
import { ContentNotice } from '../../../../ui/notice/ContentNotice'

/** A region the person belongs to and its members, read from the device. */
export default function Region() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const focused = useIsFocused()
  const barInset = useBarInset()
  const { createdAt, members, name, note, notice, owner, title } = useRegion(Number(id))
  const ago = useTimeAgo(createdAt ?? 0)
  return (
    <>
      <Stack.Screen options={{ title }} />
      {/* While it loads, the form with grey bars for its values. */}
      {notice ? (
        <SheetForm bottom={barInset} empty={<ContentNotice {...notice} announce={focused} />}>
          {null}
        </SheetForm>
      ) : (
        <RegionForm
          announce={focused}
          created={createdAt == null ? undefined : ago}
          members={members}
          name={name}
          note={note}
          owner={owner}
        />
      )}
    </>
  )
}
