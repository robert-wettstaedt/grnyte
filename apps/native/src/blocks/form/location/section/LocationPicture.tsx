import { HStack, RNHostView } from '@expo/ui/swift-ui'
import { listRowInsets } from '@expo/ui/swift-ui/modifiers'
import { View } from 'react-native'
import { BlockMap } from '../../../../feed/place/map/BlockMap'
import type { Spot } from '../../../../forms/edit/edited'
import { m } from '../../../../paraglide/messages'

/** The still map as a row of the form, from edge to edge. */
export const LocationPicture = ({ at }: { at: Spot }) => (
  <HStack modifiers={[listRowInsets({ bottom: 0, leading: 0, top: 0, trailing: 0 })]}>
    <RNHostView matchContents={{ vertical: true }}>
      <View style={{ flexDirection: 'row' }}>
        {/* Starts narrow and grows, as in `FormBody`: the row never gets narrower than its content starts. */}
        <View
          accessibilityLabel={m.blocks_add_locationSet()}
          accessibilityRole="image"
          accessible
          style={{ flexGrow: 1, width: 200 }}
        >
          <BlockMap at={at} />
        </View>
      </View>
    </RNHostView>
  </HStack>
)
