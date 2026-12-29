import { StyleSheet, View } from 'react-native'
import { ActionButton } from '../../../auth/ui/ActionButton'
import { m } from '../../../paraglide/messages'

/** Below the days that show, while there are more. */
export const MoreDays = ({ onPress }: { onPress: () => void }) => (
  <View style={styles.more}>
    <ActionButton inline label={m.common_showMore()} onPress={onPress} outlined testID="moreDays" />
  </View>
)

const PADDING = 20
// Android's button is 0 high until Compose has measured it: a new one would pull the end of the list up for a moment.
const BUTTON = 48

const styles = StyleSheet.create({
  more: { alignItems: 'center', minHeight: BUTTON + 2 * PADDING, paddingVertical: PADDING },
})
