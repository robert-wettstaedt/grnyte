import { useOwnTypes } from '../../../../ascents/own/useOwnTypes'
import { m } from '../../../../paraglide/messages'
import { placeLine } from '../../../../profile/routes/firstAscents/section'
import { useFirstAscents } from '../../../../profile/routes/firstAscents/useFirstAscents'
import { RouteListPage } from '../../../../profile/routes/list/RouteListPage'

/** All of the signed-in person's first ascents. */
export default function FirstAscents() {
  const { retry, routes, state } = useFirstAscents()
  return (
    <RouteListPage
      detailOf={placeLine(routes)}
      empty={{ description: m.profile_noFirstAscentsBody(), icon: 'flag', title: m.profile_noFirstAscents() }}
      ids={routes.map(({ id }) => id)}
      retry={retry}
      state={state}
      title={m.profile_firstAscents()}
      types={useOwnTypes()}
    />
  )
}
