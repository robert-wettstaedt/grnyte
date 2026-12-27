import type { CardAccolade } from '@grnyte/shared/entities/feed/event/card/card'
import { claimMessage } from '@grnyte/shared/entities/feed/event/card/claim'
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { messageByKey } from '../../i18n/byKey'
import { Icon } from '../../icons/Icon'
import { m } from '../../paraglide/messages'
import { TINT_WASH } from '../../theme/roles'
import { useTheme } from '../../theme/useTheme'
import { BADGE, GROUP, groupRow, PICTURE_GAP } from '../../ui/group'

/** The one thing an entry may boast about, at the head of its rows. */
export function ClaimStrip({ claim }: { claim: CardAccolade }) {
  const { onTintWash, surface, tint } = useTheme()
  const height = 18 * useWindowDimensions().fontScale
  const { key, params } = claimMessage(claim.accolade, claim.name || m.common_unnamed())
  return (
    <View style={[groupRow(true, false), styles.strip, { backgroundColor: surface }]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: tint, opacity: TINT_WASH }]} />
      <View style={[styles.medal, { height }]}>
        <Icon color={onTintWash} name="award" size={16} />
      </View>
      <Text style={[styles.text, { color: onTintWash }]}>{messageByKey(key, params)}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  medal: { alignItems: 'center', justifyContent: 'center', width: BADGE },
  strip: { flexDirection: 'row', gap: PICTURE_GAP, paddingHorizontal: GROUP.padding, paddingVertical: 8 },
  text: { flex: 1, fontSize: 13, fontWeight: '600', lineHeight: 18 },
})
