import { createContext, useContext } from 'react'
import { useColorScheme } from 'react-native'
import { useGroupColors } from '../group'

/** Set where the rows stand on Apple's glass: a white card would cover it. */
export const OnGlass = createContext(false)

/** Behind the rows of a card. On glass Apple's `tertiarySystemFill`, as in Maps, in numbers that can fade over. */
export function useRowGround() {
  const { group } = useGroupColors()
  const fill = `rgba(118, 118, 128, ${useColorScheme() === 'dark' ? 0.24 : 0.12})`
  return {
    backgroundColor: useContext(OnGlass) ? fill : group,
    transitionDuration: 200,
    transitionProperty: 'backgroundColor' as const,
  }
}
