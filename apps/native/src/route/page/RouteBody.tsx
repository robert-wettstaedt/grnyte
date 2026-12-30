import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { LoadingText } from '../../loading/LoadingText'
import { Placeholder } from '../../loading/Placeholder'
import { m } from '../../paraglide/messages'
import { ThemedText } from '../../theme/ThemedText'
import { GROUP, useGroupColors } from '../../ui/group'
import type { RoutePage } from '../data/routePage'
import { BelongsTo } from '../section/BelongsTo'
import { SectionHeading } from '../section/SectionHeading'
import { FirstAscent } from './FirstAscent'

interface Props {
  /** The row of buttons. */
  actions?: ReactNode
  /** The text, where the route has one. */
  description?: ReactNode
  /** How far away it is. */
  distance?: ReactNode
  onBlock: () => void
  /** Nothing while it loads. */
  route: RoutePage | undefined
  /** Its best topo, or an editor's way to draw it. */
  topo?: ReactNode
}

/** What stands on a route's page, from its topo to who climbed it first. A part it does not have is left out. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function RouteBody({ actions, description, distance, onBlock, route, topo }: Props) {
  const { group } = useGroupColors()
  if (route == null)
    return (
      // Only boxes, which hold back at first: a name shown here would move once the parts above it are known.
      <View style={{ gap: 16, paddingTop: 16 }}>
        <Placeholder style={styles.photo} />
        <Placeholder style={[styles.box, { height: 56 }]} />
        {/* Below its heading. */}
        <Placeholder style={[styles.box, { height: 64, marginTop: 36 }]} />
        <View style={styles.beside}>
          <LoadingText style={styles.text} value={undefined} width="90%" />
          <LoadingText style={styles.text} value={undefined} />
        </View>
      </View>
    )
  const { block, firstAscents, firstAscentYear, region, tags } = route
  return (
    <>
      {topo != null && <View style={[styles.beside, { paddingTop: 16 }]}>{topo}</View>}
      {distance}
      <View style={[styles.beside, { paddingTop: 12 }]}>{actions}</View>
      <BelongsTo kind="block" name={block.name} onPress={onBlock} region={region} topo={block.topo} />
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
          <SectionHeading title={m.routes_form_descriptionLabel()} />
          <View style={styles.beside}>{description}</View>
        </>
      )}
      {(firstAscents.length > 0 || firstAscentYear != null) && (
        <>
          <SectionHeading title={m.routes_form_faLabel()} />
          <FirstAscent firstAscents={firstAscents} firstAscentYear={firstAscentYear} />
        </>
      )}
    </>
  )
}

const styles = StyleSheet.create({
  beside: { paddingHorizontal: GROUP.margin },
  box: { borderRadius: 12, marginHorizontal: GROUP.margin },
  photo: { aspectRatio: 4 / 3, borderRadius: 12, marginHorizontal: GROUP.margin },
  tag: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 4, paddingTop: 16 },
  text: { fontSize: 17, lineHeight: 25 },
})
