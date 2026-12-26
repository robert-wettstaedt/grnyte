import { View } from 'react-native'
import { m } from '../../paraglide/messages'
import { ContentNotice } from './ContentNotice'
import type { ContentNoticeProps } from './props'

/** A search without a match. The view keeps it at the top of the list: the keyboard covers the middle, and in Android's
 *  half-high sheet that lies below the screen. */
export function SearchNotice({ announce, query }: Pick<ContentNoticeProps, 'announce'> & { query: string }) {
  return (
    <View>
      <ContentNotice
        announce={announce}
        description={m.search_noResults_body()}
        icon="search"
        title={m.search_noResults({ query })}
      />
    </View>
  )
}
