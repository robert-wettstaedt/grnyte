import { eventsQueryDefs } from '$lib/entities/feed/event/model/queries'
import { notificationsQueryDefs } from '$lib/entities/feed/notification/model/queries'
import { reactionsQueryDefs } from '$lib/entities/feed/reaction/model/queries'
import { areasQueryDefs } from '$lib/entities/guidebook/area/model/queries'
import { firstAscensionistsQueryDefs } from '$lib/entities/guidebook/attributes/firstAscensionist/model/queries'
import { geolocationsQueryDefs } from '$lib/entities/guidebook/attributes/geolocation/model/queries'
import { gradesQueryDefs } from '$lib/entities/guidebook/attributes/grade/model/queries'
import { blocksQueryDefs } from '$lib/entities/guidebook/block/model/queries'
import { filesQueryDefs } from '$lib/entities/guidebook/file/model/queries'
import { routesQueryDefs } from '$lib/entities/guidebook/route/model/queries'
import { ascentsQueryDefs } from '$lib/entities/logbook/ascent/model/queries'
import { favoritesQueryDefs } from '$lib/entities/logbook/favorite/model/queries'
import { regionsQueryDefs } from '$lib/entities/membership/region/model/queries'
import { rolePermissionsQueryDefs } from '$lib/entities/membership/rolePermission/model/queries'
import { usersQueryDefs } from '$lib/entities/membership/user/model/queries'
import { reportsQueryDefs } from '$lib/entities/moderation/report/model/queries'
import { defineQueries } from '@rocicorp/zero'
import { guidebookQueryDefs } from './guidebook'

export const queries = defineQueries({
  ...areasQueryDefs,
  ...ascentsQueryDefs,
  ...blocksQueryDefs,
  ...eventsQueryDefs,
  ...favoritesQueryDefs,
  ...filesQueryDefs,
  ...firstAscensionistsQueryDefs,
  ...geolocationsQueryDefs,
  ...gradesQueryDefs,
  ...guidebookQueryDefs,
  ...notificationsQueryDefs,
  ...reactionsQueryDefs,
  ...regionsQueryDefs,
  ...reportsQueryDefs,
  ...rolePermissionsQueryDefs,
  ...routesQueryDefs,
  ...usersQueryDefs,
})
