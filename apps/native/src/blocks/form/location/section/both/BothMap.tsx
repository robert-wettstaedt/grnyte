import { useWindowDimensions } from 'react-native'
import { StillMap } from '../../../../../feed/place/map/StillMap'
import { m } from '../../../../../paraglide/messages'
import type { Both } from './both'
import { NamedSpot } from './NamedSpot'
import { edgesOf, firstIsAbove } from './room'

/** Higher than the map of one location, for the names. */
const HEIGHT = 144

/** Both versions of a location, each with its name. The chosen one stands out. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function BothMap({ mine, name, side, theirs }: Both) {
  const edges = edgesOf(useWindowDimensions().fontScale)
  const isMine = side === 'mine'
  return (
    // Always in this order, so that a switch moves neither the map nor a name.
    <StillMap edges={edges} height={HEIGHT} points={[mine, theirs]}>
      {([first, second]) => {
        if (first == null || second == null) return null
        const above = firstIsAbove([first, second])
        const under = first.x === second.x && first.y === second.y
        return (
          <>
            <NamedSpot
              above={above}
              at={first}
              chosen={isMine}
              estimated={mine.estimated}
              name={m.queued_mine()}
              under={under}
            />
            <NamedSpot
              above={!above}
              at={second}
              chosen={!isMine}
              estimated={theirs.estimated}
              name={name}
              under={under}
            />
          </>
        )
      }}
    </StillMap>
  )
}
