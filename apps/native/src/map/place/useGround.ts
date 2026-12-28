import { isLiquidGlassAvailable } from 'expo-glass-effect'
import { useGroupColors } from '../../ui/group'

/** Behind a place's page: nothing on Apple's glass, which it would cover. */
export function useGround(): string {
  const { page } = useGroupColors()
  return isLiquidGlassAvailable() ? 'transparent' : page
}
