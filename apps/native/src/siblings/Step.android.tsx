import { Icon, IconButton } from '@expo/ui/jetpack-compose'
import { testID } from '@expo/ui/jetpack-compose/modifiers'
import type { SheetNav } from '@grnyte/shared/navigation/siblings'
import { router } from 'expo-router'
import { nativeIcon } from '../icons/nativeIcon'
import { m } from '../paraglide/messages'

/** Replaces the screen, so back returns to where the person came from and never walks siblings. */
export function Step({ direction, to }: { direction: 'next' | 'previous'; to: SheetNav['next'] }) {
  const next = direction === 'next'
  return (
    <IconButton modifiers={[testID(next ? 'siblingNext' : 'siblingPrevious')]} onClick={() => router.replace(to.href)}>
      {/* The name is part of the label: Compose takes no separate value from here. */}
      <Icon
        contentDescription={`${next ? m.common_nextEntry() : m.common_previousEntry()}, ${to.label}`}
        size={24}
        source={nativeIcon(next ? 'chevron-down' : 'chevron-up') as number}
      />
    </IconButton>
  )
}
