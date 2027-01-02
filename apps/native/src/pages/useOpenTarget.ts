import { useShowOnMap } from '../map/place/places'
import { notYet } from '../ui/notYet'
import { openPage } from './onTab'
import type { Target } from './target'

export function useOpenTarget() {
  const showOnMap = useShowOnMap()
  return (target: Target) => {
    if ('gap' in target) return notYet(target.gap)
    if ('page' in target) return openPage(target.page)
    showOnMap(target.place)
  }
}
