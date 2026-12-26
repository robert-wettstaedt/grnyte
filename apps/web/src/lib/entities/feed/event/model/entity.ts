import type { Geolocation } from '$lib/entities/guidebook/attributes/geolocation/model/dto'
import type { MediaFile } from '$lib/entities/guidebook/file/model/dto'
import type { RouteListItem } from '$lib/entities/guidebook/route/model/dto'
import type { AscentType } from '$lib/entities/logbook/ascent/model/dto'
import type { DisplayName } from '$lib/entities/ref/displayName'
import type { Coords } from '$lib/map/base/map'
import type { Accolade } from '@grnyte/shared/entities/logbook/ascent/accolade'

/** The slice of a route a card's row renders. A `RouteListItem` satisfies it. */
export type EntityRoute = Pick<
  RouteListItem,
  'description' | 'gradeFk' | 'name' | 'rating' | 'tags' | 'topoImagePath' | 'topoPoints'
>

/**
 * One hydrated entity, flattened into exactly what a card renders. Deliberately one
 * flat shape rather than a union per entity kind: the card picks a row component from
 * `row` and every other field is optional, so the feed's hydration pass maps four
 * different list resources into it without four different mappers.
 */
export interface EventEntity {
  /**
   * The one claim this send earned, decided when it was logged and stored on the ascent.
   *
   * Read rather than derived: the climber's twelve months of history is what it is measured
   * against, and syncing that to every reader of the feed to re-answer a question the write path
   * already answered is the cost this exists to avoid.
   */
  accolade?: Accolade
  /**
   * The climber's own grade opinion (`ascents.gradeFk`), which is NOT the community grade the
   * route row beside it renders. A card that logged one shows it in its own labelled strip,
   * because two grades side by side with nothing to tell them apart reads as a bug.
   */
  ascentGradeFk?: number
  /** The climber's own rating, in the same strip and for the same reason. */
  ascentRating?: number
  /** Ascent type when the row stands for an ascent, so its route row shows the status glyph. */
  ascentType?: AscentType
  /**
   * When the ascent was climbed (`ascents.dateTime`), which is not when it was logged. The
   * card's clock is the log time, so a session logged the morning after says so in its sub line.
   */
  climbedAt?: number
  /**
   * Whose ascent it is (`ascents.createdBy`). A region admin may edit anyone's, so the
   * headline has to say whether the actor edited their own or somebody else's; without
   * this it can only say "an ascent", which is what nobody could read.
   */
  climberFk?: number
  /** That climber's username, for the headline slot. */
  climberName?: string
  /** Breadcrumb path for the row, e.g. the parent area and block. */
  /** Ancestor names, each minted: a crumb is an entity's name, so a blank one is a stray separator
   *  rather than a shorter trail. */
  crumbs?: DisplayName[]
  /** Secondary line for area and block rows. */
  description?: string
  /** Media the card renders full width above the rows. */
  files?: MediaFile[]
  /**
   * The block's pin, drawn as a map thumbnail on the card that created it. The create row
   * carries no coordinates of its own, so this is the pin as it stands today.
   */
  geolocation?: Geolocation
  /** Already-resolved row link. */
  href?: string
  /** The ascent's humidity, half of the conditions pill in the same strip as the grade. */
  humidity?: number
  /** The card's headline text, deliberately NOT `DisplayName`: an invitation puts an email
   *  address here and a tombstone puts `''`, so it is "what this card is about". */
  name: string
  /** An ascent's notes, quoted under the rows. */
  note?: string
  /**
   * The area's approach paths (`areas.geoPaths`, already decoded), drawn on the thumbnail of a
   * parking change. Only areas carry any, which is what keeps a block's location line pathless.
   */
  paths?: Coords[][]
  /** The route the row renders, for `route` rows. */
  route?: EntityRoute
  /** Which entity row the card renders. `none` renders the name alone. */
  row: 'area' | 'block' | 'none' | 'route' | 'user'
  /** The ascent's temperature, the other half of the conditions pill. */
  temperature?: number
  /** Thumbnail for block rows. */
  topoImagePath?: string
}
