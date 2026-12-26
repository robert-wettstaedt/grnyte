import type { ReactionChip as Reaction } from '@grnyte/shared/entities/feed/reaction/chips'
import { Platform, StyleSheet, Text } from 'react-native'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { Chip, LINE } from './Chip'

interface Props {
  chip: Reaction
  /** Gives or takes back this emoji. Without it the chip only reads, and a tap shows who it was. */
  onPress?: () => void
  /** Shows who reacted. */
  onWho: () => void
}

/** One emoji and how many gave it. Holding it shows who reacted. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function ReactionChip({ chip, onPress, onWho }: Props) {
  const { muted, onSelected, onTintWash, text } = useTheme()
  const { count, emoji, mine } = chip
  const reads = onPress == null
  const own = Platform.OS === 'ios' ? onTintWash : onSelected
  const who = m.reactions_people()
  return (
    <Chip
      accessibilityActions={reads ? undefined : [{ label: who, name: 'who' }]}
      accessibilityHint={reads ? who : undefined}
      accessibilityLabel={`${emoji}, ${count}`}
      accessibilityState={reads ? undefined : { selected: mine }}
      look={reads ? 'reads' : mine ? 'own' : 'plain'}
      onAccessibilityAction={({ nativeEvent }) => nativeEvent.actionName === 'who' && onWho()}
      onLongPress={onWho}
      onPress={onPress ?? onWho}
      testID={`reaction-${emoji}`}
    >
      <Text style={[styles.emoji, { color: text }]}>{emoji}</Text>
      <Text style={[styles.count, { color: reads ? muted : mine ? own : text }]}>{count}</Text>
    </Chip>
  )
}

const styles = StyleSheet.create({
  count: { fontSize: 15, fontVariant: ['tabular-nums'], fontWeight: '500', lineHeight: 20 },
  emoji: { fontSize: 16, lineHeight: LINE },
})
