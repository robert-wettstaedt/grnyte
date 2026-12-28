import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { LoadingText } from '../../loading/LoadingText'
import { Placeholder } from '../../loading/Placeholder'
import { m } from '../../paraglide/messages'
import { ThemedText } from '../../theme/ThemedText'
import { GROUP, GROUP_HEADING, useGroupColors } from '../../ui/group'
import { kindOf } from '../../ui/kind/kind'
import type { RoutePage } from '../data/routePage'
import { FirstAscent } from './FirstAscent'
import { ParentRow } from './ParentRow'

interface Props {
  /** The row of buttons. */
  actions?: ReactNode
  /** The text, where the route has one. */
  description?: ReactNode
  /** How far away it is. */
  distance?: ReactNode
  onBlock: () => void
  /** What it lies in, where that is known before the rest. */
  parent?: Pick<RoutePage, 'block' | 'region'>
  /** Nothing while it loads. */
  route: RoutePage | undefined
  /** Its best topo, or an editor's way to draw it. */
  topo?: ReactNode
}

/** What stands on a route's page, from its block to who climbed it first. A part it does not have is left out. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function RouteBody({ actions, description, distance, onBlock, parent, route, topo }: Props) {
  const { group, heading: color } = useGroupColors()
  const heading = (words: string) => (
    <ThemedText accessibilityRole="header" style={[GROUP_HEADING, styles.heading, { color }]}>
      {words}
    </ThemedText>
  )
  if (route == null)
    return (
      <View style={{ gap: 16 }}>
        <ParentRow kind={kindOf('block')} name={parent?.block.name} onPress={onBlock} region={parent?.region} />
        <Placeholder style={styles.photo} />
        <View style={styles.beside}>
          <LoadingText style={styles.text} value={undefined} width="90%" />
          <LoadingText style={styles.text} value={undefined} />
        </View>
      </View>
    )
  const { block, firstAscents, firstAscentYear, region, tags } = route
  return (
    <>
      <ParentRow kind={kindOf('block')} name={block.name} onPress={onBlock} region={region} />
      {topo != null && <View style={[styles.beside, { paddingTop: 16 }]}>{topo}</View>}
      {distance}
      <View style={[styles.beside, { paddingVertical: 12 }]}>{actions}</View>
      {tags.length > 0 && (
        <View style={[styles.beside, styles.tags]}>
          {tags.map((tag) => (
            <View key={tag} style={[styles.tag, { backgroundColor: group }]}>
              <ThemedText style={{ fontSize: 15, lineHeight: 20 }}>{tag}</ThemedText>
            </View>
          ))}
        </View>
      )}
      {description != null && (
        <>
          {heading(m.routes_form_descriptionLabel())}
          <View style={styles.beside}>{description}</View>
        </>
      )}
      {(firstAscents.length > 0 || firstAscentYear != null) && (
        <>
          {heading(m.routes_form_faLabel())}
          <FirstAscent firstAscents={firstAscents} firstAscentYear={firstAscentYear} />
        </>
      )}
    </>
  )
}

const styles = StyleSheet.create({
  beside: { paddingHorizontal: GROUP.margin },
  heading: { paddingBottom: 8, paddingHorizontal: GROUP.margin, paddingTop: 24 },
  photo: { aspectRatio: 4 / 3, borderRadius: 12, marginHorizontal: GROUP.margin },
  tag: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 4 },
  text: { fontSize: 17, lineHeight: 25 },
})
