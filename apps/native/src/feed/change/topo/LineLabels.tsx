import { ASCENT_STATUS_COLORS } from '@grnyte/shared/theme/colors'
import { StyleSheet, Text, View } from 'react-native'
import { tintWash } from '../../../theme/roles'
import { useTheme } from '../../../theme/useTheme'

export interface LineLabel {
  /** None for what happened to the photo. */
  look?: 'added' | 'redrawn' | 'removed'
  text: string
}

/** What happened to each line of a topo, on the color of it. The words say it too, so none depends on its color. */
export function LineLabels({ labels }: { labels: readonly LineLabel[] }) {
  const { error, fill, text } = useTheme()
  const grounds = { added: tintWash(ASCENT_STATUS_COLORS.redpoint), redrawn: fill, removed: tintWash(error) }
  return (
    <View style={styles.labels}>
      {labels.map(({ look, text: words }, index) => (
        <Text
          key={index}
          style={[styles.text, { color: text }, look && [styles.ground, { backgroundColor: grounds[look] }]]}
        >
          {words}
        </Text>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  ground: { borderRadius: 8, overflow: 'hidden', paddingHorizontal: 8 },
  labels: { alignItems: 'center', columnGap: 6, flexDirection: 'row', flexShrink: 1, flexWrap: 'wrap', rowGap: 6 },
  text: { flexShrink: 1, fontSize: 15, lineHeight: 20, paddingVertical: 3 },
})
