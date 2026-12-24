import { gradeLabel, type GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import { usePowerSync, useQuery } from '@powersync/react'
import { useGrades } from '../../../markdown/names/grades'
import { useSignedIn } from '../../../sync/collections'
import { usePlacesOpen } from '../../place/places'
import { useExplore } from '../state'
import { placeKey } from './find'
import { RecentList } from './recent/RecentList'
import { forget, forgetAll, RECENTS_SQL, remember } from './recent/recents'
import { ResultList } from './ResultList'

interface Props {
  heading?: boolean
  /** Puts a recent search into the field. Left out, the recent searches do not show. */
  onPick?: (text: string) => void
}

/** What the map's search found, from the device, or the recent searches while the field is empty. */
export function SearchList({ heading, onPick }: Props) {
  const { found, search } = useExplore()
  const { open } = usePlacesOpen()
  const db = usePowerSync()
  const { account } = useSignedIn()
  const grades = useGrades().map(({ FB, id, V }) => ({ FB: FB ?? undefined, id, V: V ?? undefined }))
  const scale =
    useQuery<{ grading_scale: GradingScale | null }>('select grading_scale from user_settings where auth_user_fk = ?', [
      account,
    ]).data[0]?.grading_scale ?? 'FB'
  const recents = useQuery<{ id: string; text: string }>(RECENTS_SQL).data
  if (found.state === 'recents') {
    if (onPick == null) return null
    return (
      <RecentList
        onClear={() => void forgetAll(db)}
        onPick={onPick}
        onRemove={(id) => void forget(db, id)}
        recents={recents}
      />
    )
  }
  return (
    <ResultList
      gradeOf={(gradeFk) => gradeLabel(grades, scale, gradeFk)}
      heading={heading}
      onOpen={(result) => {
        const key = placeKey(result)
        if (key == null) return
        void remember(db, search)
        open(key)
      }}
      pending={found.search !== search.trim()}
      query={search}
      results={found.results}
      state={found.state}
    />
  )
}
