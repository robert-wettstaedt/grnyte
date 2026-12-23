import { ScrollView } from 'react-native'
import { useBarInset } from '../../../shell/barInset'
import { Handoffs } from '../../../temp/handoffs/Handoffs'

/** Temporary: #1272 builds the map sheet. */
export default function Place() {
  return (
    <ScrollView
      contentContainerStyle={{ padding: 24, paddingBottom: useBarInset() }}
      // Keeps the content below the sheet's header, which takes the touches on what lies under it.
      contentInsetAdjustmentBehavior="automatic"
    >
      <Handoffs />
    </ScrollView>
  )
}
