import { Stack } from 'expo-router'
import { nativeIcon } from '../../icons/nativeIcon'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import type { TypeFilterProps } from './filter'
import { typeLabels } from './typeLabels'

/** The filter as a button in the bar that opens the system's menu, the chosen type checked. */
export function TypeFilter({ choices, onChange, value }: TypeFilterProps) {
  const { tint } = useTheme()
  return (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Menu
        accessibilityLabel={m.common_filter()}
        // The symbol says that a type is chosen: iOS fills a `prominent` button only a second after its menu closes.
        icon={value === 'all' ? nativeIcon('filter') : 'line.3.horizontal.decrease.circle.fill'}
        tintColor={tint}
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
