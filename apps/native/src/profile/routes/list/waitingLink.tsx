import { StyleSheet, View } from 'react-native'
import { RouteMarks } from '../../../route/row/RouteMarks'
import type { CardLink } from '../../../ui/kind/CardRow'

/** The row of a route that is on its way. It keeps the room of a badge, a grade and stars, which make the row higher in
 *  large text. */
export const waitingLink = (key: string): CardLink => ({
  detail: null,
  end: (
    <View style={styles.unseen}>
      <RouteMarks grade="8A" gradeFk={21} rating={0} type="flash" />
    </View>
  ),
  key,
  kind: 'route',
  name: undefined,
  onPress: () => undefined,
})

const styles = StyleSheet.create({ unseen: { opacity: 0 } })
