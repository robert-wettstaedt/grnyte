import { View } from 'react-native'
import { m } from '../../paraglide/messages'
import type { RowTopo } from '../../topo/data/topoQuery'
import { kindOf, type KindName } from '../../ui/kind/kind'
import { LinkRow } from '../../ui/kind/LinkRow'
import { SectionHeading } from './SectionHeading'

interface Props {
  kind: KindName
  /** Nothing while it loads. */
  name: string | undefined
  onPress: () => void
  /** For a reader of several. */
  region?: null | string
  /** Of a block. */
  topo?: RowTopo
}

/** What a route or a place lies in. Without the heading the row reads as a link to just any area or block. */
export function BelongsTo({ kind, name, onPress, region, topo }: Props) {
  const { icon, word } = kindOf(kind)
  return (
    <View>
      <SectionHeading title={m.form_belongsTo()} />
      <LinkRow
        detail={word}
        facts={region ? m.regions_named({ name: region }) : undefined}
        icon={icon}
        name={name}
        onPress={onPress}
        testID="parent"
        topo={topo}
      />
    </View>
  )
}
