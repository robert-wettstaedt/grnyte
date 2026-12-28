import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import type { CardEntity } from '@grnyte/shared/entities/feed/event/item'
import type { StoredCoords } from '@grnyte/shared/geo/coords'
import type { MediaFile } from '../../media/files'
import type { Changed } from '../change/changed'

export type EntryRow = EventCardView<FeedEntity>['rows'][number]

/** What an entry of the feed is about, as the app's cards read it. */
export interface FeedEntity extends CardEntity {
  /** `bunnyStreamFk` is the file's `guid`: by it the shared sentence tells a video from a photo. */
  files?: (MediaFile & { bunnyStreamFk: string | undefined })[]
  /** Where a block stands. */
  geolocation?: StoredCoords
  /** The community's grade. The climber's own is `ascentGradeFk`. */
  gradeFk?: number
  /** The names around an area, a block or a route, the nearest last. Without them it is gone. */
  places?: readonly string[]
  /** The community's stars. */
  rating?: number
  /** The route's page. */
  routeId?: number
  /** An area that is a sector. */
  sector?: boolean
}

/** An entry of the feed: the shared card, and what "Show changes" lists. */
export type FeedView = ViewOf<FeedEntity>

export interface ViewOf<E extends CardEntity> extends EventCardView<E> {
  changed?: Changed[]
}
