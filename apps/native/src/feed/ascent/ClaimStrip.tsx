import type { CardAccolade } from '@grnyte/shared/entities/feed/event/card/card'
import { claimMessage } from '@grnyte/shared/entities/feed/event/card/claim'
import { StyleSheet, Text, View } from 'react-native'
import { GAP } from '../../ascents/row/opening/OpeningRow'
import { messageByKey } from '../../i18n/byKey'
import { Icon } from '../../icons/Icon'
import { m } from '../../paraglide/messages'
import { TINT_WASH } from '../../theme/roles'
import { useTheme } from '../../theme/useTheme'
import { GROUP, groupRow } from '../../ui/group'
import { BADGE } from './Climb'

/** The one thing an entry may boast about, at the head of its climbs. */
export function ClaimStrip({ claim }: { claim: CardAccolade }) {
  const { onTintWash, surface, tint } = useTheme()
  const { key, params } = claimMessage(claim.accolade, claim.name || m.common_unnamed())
  return (
    <View style={[groupRow(true, false), styles.strip, { backgroundColor: surface }]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: tint, opacity: TINT_WASH }]} />
      <View style={styles.medal}>
        <Icon color={onTintWash} name="award" size={16} />
      </View>
      <Text style={[styles.text, { color: onTintWash }]}>{messageByKey(key, params)}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  medal: { alignItems: 'center', height: 18, justifyContent: 'center', width: BADGE },
  strip: { flexDirection: 'row', gap: GAP, paddingHorizontal: GROUP.padding, paddingVertical: 8 },
  text: { flex: 1, fontSize: 13, fontWeight: '600', lineHeight: 18 },
})
