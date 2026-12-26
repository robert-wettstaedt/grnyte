import type { CardRow } from '@grnyte/shared/entities/feed/event/card/cardView'
import type { CardEntity } from '@grnyte/shared/entities/feed/event/item'
import type { MediaFile } from '../../media/files'

export type ClimbRow = CardRow<FeedEntity>

/** What an entry of the feed is about, as the app's cards read it. */
export interface FeedEntity extends CardEntity {
  /** `bunnyStreamFk` is the file's `guid`: by it the shared sentence tells a video from a photo. */
  files?: (MediaFile & { bunnyStreamFk: string | undefined })[]
  /** The community's grade. The climber's own is `ascentGradeFk`. */
  gradeFk?: number
  /** The community's stars. */
  rating?: number
  /** The route's page. */
  routeId?: number
}
