import { Icon, IconButton } from '@expo/ui/jetpack-compose'
import { testID } from '@expo/ui/jetpack-compose/modifiers'
import type { SheetNav } from '@grnyte/shared/navigation/siblings'
import { nativeIcon } from '../icons/nativeIcon'
import { m } from '../paraglide/messages'
import type { Direction } from '../ui/motion/step/travel'

/** One step to a sibling. */
type Props = {
  direction: Direction
  onStep: (href: string, direction: Direction) => void
  to: SheetNav['next']
}

export function Step({ direction, onStep, to }: Props) {
  const next = direction === 'next'
  return (
    <IconButton
      modifiers={[testID(next ? 'siblingNext' : 'siblingPrevious')]}
      onClick={() => onStep(to.href, direction)}
    >
      {/* The name, where there is one, is part of the label: Compose takes no separate value from here. */}
      <Icon
        contentDescription={[next ? m.common_nextEntry() : m.common_previousEntry(), to.label]
          .filter(Boolean)
          .join(', ')}
        size={24}
        source={nativeIcon(next ? 'chevron-down' : 'chevron-up') as number}
      />
    </IconButton>
  )
}
