import { useState, type ComponentProps, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { Placeholder } from '../../loading/Placeholder'
import { GROUP, groupRow } from '../../ui/group'
import { useRowGround } from '../../ui/kind/rowGround'
import { SectionHeading } from '../section/SectionHeading'
import { SectionNote } from '../section/SectionNote'
import { VoteCount } from '../votes/VoteCount'
import { GradeBars } from './GradeBars'

type Props = Pick<ComponentProps<typeof GradeBars>, 'columns' | 'full'> & {
  /** A row between the heading and the chart. It has the group's top corners then. */
  above?: ReactNode
  /** Behind the count at the heading's end. */
  after?: ReactNode
  /** What the count reads while no bar is chosen. */
  all: number
  /** Keeps the chart's place while the counts are on their way. */
  loading?: boolean
  /** Why there are no bars, in their place. */
  note?: ComponentProps<typeof SectionNote>
  title: string
  /** What a number counts, such as "12 votes". `chosen` for the number of one grade. */
  words: (count: number, chosen: boolean) => string
}

/** A chart of counts per grade in a group, under a heading that ends in the count of all or of the chosen bar. Without
 *  bars and without a note it is the heading alone. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function ChartSection({ above, after, all, columns, full, loading = false, note, title, words }: Props) {
  const ground = useRowGround()
  const [selected, setSelected] = useState<number>()
  const shown = columns.find(({ count, id }) => count > 0 && id === selected)
  const counted = !loading && note == null
  return (
    <>
      <SectionHeading title={title}>
        {counted && (
          <View style={styles.counts}>
            <VoteCount all={all} selected={shown} words={words} />
            {after}
          </View>
        )}
      </SectionHeading>
      {above}
      {(!counted || columns.length > 0) && (
        <View style={[groupRow(!above, true), ground]}>
          {loading ? (
            <Placeholder style={styles.loading} />
          ) : note != null ? (
            <SectionNote {...note} />
          ) : (
            <View style={{ padding: GROUP.padding }}>
              <GradeBars
                columns={columns}
                full={full}
                onSelect={(column) => setSelected(column?.id)}
                selected={shown?.id}
                words={(count) => words(count, true)}
              />
            </View>
          )}
        </View>
      )}
    </>
  )
}

const styles = StyleSheet.create({
  // Gives way long before the title does: a long line cuts the count, and what stands behind it stays whole.
  counts: { alignItems: 'center', flexDirection: 'row', flexShrink: 1000, gap: 6, minWidth: 0 },
  loading: { borderRadius: 8, height: 96, margin: GROUP.padding },
})
