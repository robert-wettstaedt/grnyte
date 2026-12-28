import { View } from 'react-native'
import { BlockMap } from '../../../../feed/place/map/BlockMap'
import type { Spot } from '../../../../forms/edit/edited'
import { useFieldLook } from '../../../../forms/fields/text/fieldLook.android'
import { m } from '../../../../paraglide/messages'

/** As `LocationPicture.tsx`, with the corners of the form's fields. */
export function LocationPicture({ at }: { at: Spot }) {
  const { box } = useFieldLook(false)
  return (
    <View
      accessibilityLabel={m.blocks_add_locationSet()}
      accessibilityRole="image"
      accessible
      style={[box, { overflow: 'hidden' }]}
    >
      <BlockMap at={at} />
    </View>
  )
}
