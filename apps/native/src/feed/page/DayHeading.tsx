import { StyleSheet, View } from 'react-native'
import { LoadingText } from '../../loading/LoadingText'
import { GROUP, GROUP_HEADING, useGroupColors } from '../../ui/group'
import { headingOf } from './items'

/** The heading above the entries of a day, a bar while they load. */
export function DayHeading({ day, now }: { day: number | undefined; now: number }) {
  const { heading } = useGroupColors()
  return (
    <View style={styles.heading}>
      <LoadingText
        accessibilityRole="header"
        style={[GROUP_HEADING, { color: heading }]}
        value={day == null ? undefined : headingOf(day, now)}
        width={80}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  heading: { paddingBottom: 4, paddingHorizontal: GROUP.margin, paddingTop: 20 },
})
