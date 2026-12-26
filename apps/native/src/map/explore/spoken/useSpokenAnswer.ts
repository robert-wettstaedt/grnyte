import { usePathname } from 'expo-router'
import { useSaid } from '../../../ui/a11y/useSaid'
import { usePlacesOpen } from '../../place/places'
import { mapInFront } from '../../place/surface'
import { useExplore } from '../state'
import { spokenOf } from './spoken'

/** Has the screen reader read each answer of the search. For the map's screen, not the list below the field, which goes as
 *  soon as Search is pressed. */
export function useSpokenAnswer() {
  const { found } = useExplore()
  const { history, typing } = usePlacesOpen()
  const front = mapInFront(usePathname())
  // Another text can have as many results.
  useSaid(front ? spokenOf(found, { typing, visits: history.visits }) : '', found.search)
}
