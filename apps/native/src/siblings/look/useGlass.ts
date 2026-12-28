import { useColorScheme } from 'react-native'
import { useTheme } from '../../theme/useTheme'

/** Tinted to 96%: glass follows the content behind it, and the violet on it would drop below 4.5:1. Plain dark glass over a photo, as the bar above it. */
export function useGlass(dark = false) {
  const { background, surface } = useTheme()
  const scheme = useColorScheme()
  if (dark) return { colorScheme: 'dark' } as const
  return scheme === 'dark'
    ? ({ colorScheme: 'dark', tintColor: `${surface}f5` } as const)
    : ({ colorScheme: 'light', tintColor: `${background}f5` } as const)
}
