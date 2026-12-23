import { useColorScheme } from 'react-native'
import { useTheme } from '../theme/useTheme'

/** Tinted to 96%: glass follows the content behind it, and the violet on it would drop below 4.5:1. */
export function useGlass() {
  const { background, surface } = useTheme()
  return useColorScheme() === 'dark'
    ? ({ colorScheme: 'dark', tintColor: `${surface}f5` } as const)
    : ({ colorScheme: 'light', tintColor: `${background}f5` } as const)
}
