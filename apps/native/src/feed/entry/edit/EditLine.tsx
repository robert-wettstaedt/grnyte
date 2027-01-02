import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { UNSPOKEN } from '../../../ascents/row/opening/ToggleRow'
import { Icon } from '../../../icons/Icon'
import { ROW_AVATAR } from '../../../profile/Avatar'
import { useTheme } from '../../../theme/useTheme'
import { GROUP, useFirstLine } from '../../../ui/group'
import type { FeedEntity } from '../../rows/entity'
import { CLOSE_ROOM, ENTRY_SPACE } from '../sentence/EntryHead'
import { Sentence } from '../sentence/Sentence'
import { detailOf, sentenceOf } from '../sentence/words'

/** An edit as one small gray line. `EditEntry` puts its button over it and says it. */
export function EditLine({ now, view }: { now: number; view: EventCardView<FeedEntity> }) {
  const { muted } = useTheme()
  const height = useFirstLine()
  const { fontScale } = useWindowDimensions()
  return (
    <View {...UNSPOKEN} style={styles.line}>
      <View style={[styles.pen, { height }]}>
        <Icon color={muted} name="edit" size={16} />
      </View>
      {/* Its first line shares its middle with the pen and the arrow. */}
      <View style={[styles.text, { paddingTop: (height - 18 * fontScale) / 2 }]}>
        <Sentence detail={detailOf(view, now)} parts={sentenceOf(view)} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: GROUP.padding,
    paddingVertical: ENTRY_SPACE,
  },
  pen: { alignItems: 'center', justifyContent: 'center', width: ROW_AVATAR },
  text: { flex: 1, paddingRight: CLOSE_ROOM },
})
