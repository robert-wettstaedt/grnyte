import { Stack } from 'expo-router'
import type { SFSymbol } from 'expo-symbols'
import { nativeIcon } from '../../icons/nativeIcon'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { ASCENT_TYPES, type AscentType } from '../types'
import type { TypeFilterProps } from './filter'
import { typeLabels } from './typeLabels'

/** The type's own symbol in a filled circle. The dashed one is a circle already. */
const CHOSEN: Record<AscentType, SFSymbol> = {
  attempt: 'circle.dashed.inset.filled',
  flash: 'bolt.circle.fill',
  redpoint: 'checkmark.circle.fill',
  repeat: 'arrow.triangle.2.circlepath.circle.fill',
}

/** The filter as a button in the bar that opens the system's menu, the chosen type checked. */
export function TypeFilter({ choices, onChange, value }: TypeFilterProps) {
  const { tint } = useTheme()
  return (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Menu
        accessibilityLabel={
          value === 'all' ? m.common_filter() : `${m.common_filter()}, ${ASCENT_TYPES[value].label()}`
        }
        // As in Apple's Photos. Not `prominent`: iOS fills that one only a second after its menu closes.
        icon={value === 'all' ? nativeIcon('filter') : CHOSEN[value]}
        tintColor={value === 'all' ? undefined : tint}
      >
        {typeLabels(choices).map(({ key, label }) => (
          <Stack.Toolbar.MenuAction isOn={key === value} key={key} onPress={() => onChange(key)}>
            {label}
          </Stack.Toolbar.MenuAction>
        ))}
      </Stack.Toolbar.Menu>
    </Stack.Toolbar>
  )
}
