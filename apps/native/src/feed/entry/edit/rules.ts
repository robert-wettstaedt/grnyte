import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import type { FeedEntity } from '../../rows/entity'
import { allBars } from '../bars/bars'

/** Whether an entry may be one small line: only edits, and no reaction to hide, also none that is not saved yet. */
export const isQuiet = (view: EventCardView<FeedEntity>) =>
  view.tier === 'compact' && allBars(view).every(({ chips }) => chips.length === 0)
