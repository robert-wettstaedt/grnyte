import { isLiquidGlassAvailable } from 'expo-glass-effect'
import { useTheme } from '../../theme/useTheme'

/** Behind a place's page: nothing on Apple's glass, which it would cover. */
export function useGround(): string {
  const { background } = useTheme()
  return isLiquidGlassAvailable() ? 'transparent' : background
}
