import type { ReactNode } from 'react'
import { ScrollView } from 'react-native'
import { useCardColors } from '../../ui/group'

/** The page of the feed, whose shade the cards stand out from. */
export function FeedPage({ children }: { children: ReactNode }) {
  const { page } = useCardColors()
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: page }}>
      {children}
    </ScrollView>
  )
}
