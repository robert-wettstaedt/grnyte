import type { SheetNav } from '@grnyte/shared/navigation/siblings'
import { Pressable } from 'react-native'
import { Icon } from '../icons/Icon'
import { m } from '../paraglide/messages'
import { useTheme } from '../theme/useTheme'
import type { Direction } from '../ui/motion/step/travel'
import { styles } from './look/styles'

const STEPS = {
  next: { icon: 'chevron-down', label: m.common_nextEntry, testID: 'siblingNext' },
  previous: { icon: 'chevron-up', label: m.common_previousEntry, testID: 'siblingPrevious' },
} as const

type Props = {
  dark?: boolean
  direction: Direction
  onStep: (href: string, direction: Direction) => void
  to: SheetNav['next']
}

/** One step to a sibling. */
export function Step({ dark, direction, onStep, to }: Props) {
  const { text } = useTheme()
  const { icon, label, testID } = STEPS[direction]
  return (
    <Pressable
      accessibilityLabel={label()}
      accessibilityRole="button"
      accessibilityValue={{ text: to.label }}
      onPress={() => onStep(to.href, direction)}
      style={({ pressed }) => [
        { alignItems: 'center', height: 44, justifyContent: 'center', width: 44 },
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      <Icon color={dark ? '#fff' : text} name={icon} size={18} />
    </Pressable>
  )
}
