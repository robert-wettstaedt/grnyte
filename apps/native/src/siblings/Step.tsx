import type { SheetNav } from '@grnyte/shared/navigation/siblings'
import { router } from 'expo-router'
import { Pressable } from 'react-native'
import { Icon } from '../icons/Icon'
import { m } from '../paraglide/messages'
import { useTheme } from '../theme/useTheme'
import { styles } from './styles'

/** Replaces the screen, so back returns to where the person came from and never walks siblings. */
export function Step({ direction, to }: { direction: 'next' | 'previous'; to: SheetNav['next'] }) {
  const { text } = useTheme()
  return (
    <Pressable
      accessibilityLabel={direction === 'next' ? m.common_nextEntry() : m.common_previousEntry()}
      accessibilityRole="button"
      accessibilityValue={{ text: to.label }}
      onPress={() => router.replace(to.href)}
      style={({ pressed }) => [
        { alignItems: 'center', height: 44, justifyContent: 'center', width: 44 },
        pressed && styles.pressed,
      ]}
      testID={direction === 'next' ? 'siblingNext' : 'siblingPrevious'}
    >
      <Icon color={text} name={direction === 'next' ? 'chevron-down' : 'chevron-up'} size={18} />
    </Pressable>
  )
}
