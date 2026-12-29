import { StyleSheet, View } from 'react-native'
import { UNSPOKEN } from '../../ascents/row/opening/ToggleRow'
import { m } from '../../paraglide/messages'
import { RouteMarks } from '../../route/row/RouteMarks'
import { SeeAllRow } from '../../route/section/SeeAllRow'
import type { CardLink } from '../../ui/kind/CardRow'
import { LinkCard } from '../../ui/kind/LinkCard'
import { cardLink, type CardOptions } from './cardLink'
import type { RouteRow } from './routes'

/** How many routes of a list its card shows. */
export const SHOWN = 6

interface Props extends CardOptions {
  /** How many routes the list has. */
  count: number
  /** The routes are on their way: until there is one, placeholders stand for them. */
  loading: boolean
  onAll: () => void
  /** The first `SHOWN` of the list. A new order keeps the card's `key`, so its rows slide. */
  routes: readonly RouteRow[]
  /** Of the last row, which shows all. */
  testID: string
}

/** The first routes of a list on a climber's profile as the rows of a card, and a way to all of them. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories
export function RouteCard({ count, loading, onAll, routes, testID, ...options }: Props) {
  const waits = loading && routes.length === 0
  const links = waits
    ? Array.from({ length: Math.min(count, SHOWN) }, waiting)
    : routes.map((route) => cardLink(route, options))
  if (links.length === 0) return null
  return (
    <View {...(waits && UNSPOKEN)} style={styles.card}>
      <LinkCard
        alike
        foot={count > SHOWN && <SeeAllRow label={m.search_showAll({ count })} onPress={onAll} testID={testID} />}
        // A card of its own while it loads: the first rows then take the placeholders' place without a fade.
        key={String(waits)}
        links={links}
      />
    </View>
  )
}

const styles = StyleSheet.create({ card: { marginTop: 12 }, unseen: { opacity: 0 } })

/** It keeps the room of a badge, a grade and stars, which make the row higher in large text. */
const waiting = (_: unknown, index: number): CardLink => ({
  detail: null,
  end: (
    <View style={styles.unseen}>
      <RouteMarks grade="8A" gradeFk={21} rating={0} type="flash" />
    </View>
  ),
  key: `waiting-${index}`,
  kind: 'route',
  name: undefined,
  onPress: () => undefined,
})
