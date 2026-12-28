import type { ComponentProps } from 'react'
import { StyleSheet, View } from 'react-native'
import { Placeholder } from '../../../loading/Placeholder'
import type { MediaFile } from '../../../media/files'
import { STRIP } from '../../../media/grid/measures'
import { MediaGrid } from '../../../media/grid/MediaGrid'
import { m } from '../../../paraglide/messages'
import { GROUP, groupRow, useGroupColors } from '../../../ui/group'
import { SectionHeading } from '../../section/SectionHeading'
import { SectionNote } from '../../section/SectionNote'

interface Props {
  files: MediaFile[]
  /** The room beside the page's column: the strip runs past it to the edges of the screen. */
  insets: { left: number; right: number }
  loading?: boolean
  /** Why there are no files, in their place. */
  note?: ComponentProps<typeof SectionNote>
  onOpen: (file: MediaFile) => void
}

/** A route's photos and videos under their heading. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function MediaSection({ files, insets, loading = false, note, onOpen }: Props) {
  const { group } = useGroupColors()
  return (
    <>
      <View style={{ marginLeft: insets.left, marginRight: insets.right }}>
        <SectionHeading title={m.routes_form_mediaLabel()} />
        {loading ? (
          <View style={styles.loading}>
            <Placeholder style={[styles.tile, { aspectRatio: 4 / 3 }]} />
            <Placeholder style={[styles.tile, { flex: 1 }]} />
          </View>
        ) : (
          note && (
            <View style={[groupRow(true, true), { backgroundColor: group }]}>
              <SectionNote {...note} />
            </View>
          )
        )}
      </View>
      {!loading && !note && (
        <MediaGrid
          files={files}
          onOpen={onOpen}
          padding={{ left: insets.left + GROUP.margin, right: insets.right + GROUP.margin }}
        />
      )}
    </>
  )
}

const styles = StyleSheet.create({
  loading: { flexDirection: 'row', gap: STRIP.gap, paddingHorizontal: GROUP.margin },
  tile: { borderRadius: STRIP.radius, height: STRIP.height },
})
