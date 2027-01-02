import { usePowerSync } from '@powersync/react'
import { useRouter } from 'expo-router'
import { ActionRow } from '../../actions/ActionRow'
import type { MenuEntry } from '../../actions/rules/entries'
import { openDirections, shareLink } from '../../handoff/open'
import { saveFavorite } from '../../handoff/save'
import { useSignedIn } from '../../sync/collections'
import { useRead } from '../../sync/read/useRead'
import { useSynced } from '../../sync/read/useSynced'
import { notYet } from '../../ui/notYet'
import type { RoutePage } from '../data/routePage'

const SAVES_SQL = `select count(*) as count, coalesce(sum(auth_user_fk = ?1), 0) as mine
  from favorites where route_fk = ?2`

interface Props {
  /** What the reader's role allows. */
  entries: MenuEntry[]
  onShowOnMap: () => void
  route: Pick<RoutePage, 'id' | 'spot'>
}

/** The buttons of a route's page. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function RouteActions({ entries, onShowOnMap, route: { id, spot } }: Props) {
  const db = usePowerSync()
  const router = useRouter()
  const { account } = useSignedIn()
  const everyone = useSynced('region_activity')
  const { answered, data } = useRead<{ count: number; mine: number }>(SAVES_SQL, [account, id], everyone)
  const [saves] = data
  const saved = (saves?.mine ?? 0) > 0
  return (
    <ActionRow
      menu={{
        entries,
        // fallow-ignore-next-line complexity -- CRAP only: no component runner; which entries show is tested, checked on devices
        onSelect: (entry) => {
          // `navigate`: two quick taps open one form.
          if (entry === 'edit' || entry === 'merge' || entry === 'move') router.navigate(`/routes/${id}/${entry}`)
          // Only the menu of a block or an area has these.
          else if (entry !== 'move-on-map' && entry !== 'add-parking') notYet(entry)
        },
      }}
      onDirections={spot && (() => openDirections(spot))}
      onShare={() => shareLink(`/routes/${id}`)}
      onShowOnMap={spot && onShowOnMap}
      save={
        saves
          ? {
              count: everyone ? saves.count : undefined,
              onToggle: () => {
                // While it is read again, the answer is still the older one.
                if (answered) void saveFavorite(db, account, { entityId: id, entityType: 'route', saved: !saved })
              },
              saved,
            }
          : null
      }
      screen="route"
    />
  )
}
