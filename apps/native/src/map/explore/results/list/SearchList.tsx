import { usePowerSync, useQuery } from '@powersync/react'
import { useOwnTypes } from '../../../../ascents/own/useOwnTypes'
import { useGradeOf } from '../../../../settings/useGradeOf'
import { readOf } from '../../../../sync/read/readOf'
import { usePlacesOpen } from '../../../place/places'
import { useExplore } from '../../state'
import { placeKey } from '../find'
import { RecentList } from '../recent/RecentList'
import { forget, forgetAll, RECENTS_SQL, remember } from '../recent/recents'
import { ResultList } from './ResultList'

interface Props {
  /** Reads out that nothing was found. The list below the field leaves it to `useSpokenAnswer`, which waits for the typing. */
  announce?: boolean
  heading?: boolean
  /** A page is about to open over the list. */
  onLeave?: () => void
  /** Puts a recent search into the field. Left out, the recent searches do not show. */
  onPick?: (text: string) => void
  /** Whether the reader had scrolled this list, which goes back there. */
  scrolled?: () => boolean
}

/** What the map's search found, from the device, or the recent searches while the field is empty. */
export function SearchList({ announce, heading, onLeave, onPick, scrolled }: Props) {
  const { found, search } = useExplore()
  const { goTo, open } = usePlacesOpen()
  const db = usePowerSync()
  const gradeOf = useGradeOf()
  const types = useOwnTypes()
  const recents = useQuery<{ id: string; text: string }>(RECENTS_SQL)
  if (found.state === 'recents') {
    // Until they are read, nobody knows that there are none.
    if (onPick == null || !readOf(recents).answered) return null
    return (
      <RecentList
        onClear={() => void forgetAll(db)}
        onPick={onPick}
        onRemove={(id) => void forget(db, id)}
        recents={recents.data}
      />
    )
  }
  return (
    <ResultList
      announce={announce}
      gradeOf={gradeOf}
      heading={heading}
      onOpen={(result) => {
        void remember(db, search)
        if (result.kind === 'route') {
          onLeave?.()
          return goTo(`/explore/routes/${result.id}`)
        }
        const key = placeKey(result)
        if (key != null) open(key)
      }}
      pending={found.pending}
      query={found.search ?? ''}
      results={found.results}
      scrolled={scrolled}
      state={found.state}
      types={types}
    />
  )
}
