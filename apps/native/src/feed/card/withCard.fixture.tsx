import type { ReactElement } from 'react'
import { EntryCard } from './EntryCard'
import { FeedPage } from './FeedPage.fixture'

/** For entries that bring their own cards. */
export const withPage = (Story: () => ReactElement) => (
  <FeedPage>
    <Story />
  </FeedPage>
)

/** For an entry without `EditEntry` around it, or a part of one. */
export const withCard = (Story: () => ReactElement) => (
  <EntryCard>
    <Story />
  </EntryCard>
)
