import { useOwnTypes } from '../../../../ascents/own/useOwnTypes'
import { useFavorites } from '../../../../favorites/useFavorites'
import { m } from '../../../../paraglide/messages'
import { RouteListPage } from '../../../../profile/routes/list/RouteListPage'

/** All of the signed-in person's favorite routes. */
export default function Favorites() {
  const { retry, routes, routesState } = useFavorites()
  return (
    <RouteListPage
      empty={{
        description: m.profile_noFavoriteRoutesBody(),
        icon: 'bookmark',
        title: m.profile_noFavoriteRoutes(),
      }}
      ids={routes}
      retry={retry}
      state={routesState}
      title={m.profile_favorites()}
      types={useOwnTypes()}
    />
  )
}
