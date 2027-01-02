import { StyleSheet, View } from 'react-native'
import { UNSPOKEN } from '../../ascents/row/opening/ToggleRow'
import { TileNotice } from '../../media/grid/TileNotice'
import { VideoPoster } from '../../media/image/VideoPoster'
import { Avatar, ROW_AVATAR } from '../../profile/Avatar'
import { useTheme } from '../../theme/useTheme'
import type { InboxLead as Lead } from './words'

const unused = () => {}

/** What stands at the start of an inbox row: who acted, a symbol for a notice nobody signs, or a ready video's frame.
 *  The sentence beside it says the same, so a screen reader passes it. */
export function InboxLead({ lead }: { lead: Lead }) {
  const { fill } = useTheme()
  if (lead.kind === 'video') {
    return (
      <View {...UNSPOKEN} style={[styles.frame, { backgroundColor: fill }]}>
        <VideoPoster fit="cover" guid={lead.guid} missing={<TileNotice icon="play" />} onAspect={unused} />
      </View>
    )
  }
  return (
    <View {...UNSPOKEN}>
      {lead.kind === 'person' ? <Avatar name={lead.name} /> : <Avatar icon={lead.icon} name={null} />}
    </View>
  )
}

const styles = StyleSheet.create({
  frame: { borderRadius: 8, height: ROW_AVATAR, overflow: 'hidden', width: ROW_AVATAR },
})
