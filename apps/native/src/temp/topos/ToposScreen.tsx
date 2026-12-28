import { useQuery } from '@powersync/react'
import { router } from 'expo-router'
import { Button, ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { LinkRow } from '../../ui/kind/LinkRow'

/** Temporary: topos of the account's regions, until a block's page links to its own (#1328). */
export function ToposScreen() {
  const colors = useTheme()
  const insets = useSafeAreaInsets()
  // Upright photos first: the seeded ones are nearly all landscape.
  const { data } = useQuery<{ block: number; lines: number; name: null | string; topo: number; upright: number }>(
    `select t.block_fk as block, t.nid as topo, (select b.name from blocks b where b.nid = t.block_fk) as name,
       (select count(*) from topo_routes tr where tr.topo_fk = t.nid) as lines,
       coalesce((select f.height > f.width from files f where f.id = t.file_fk), 0) as upright
     from topos t order by upright desc, lines desc, t.nid limit 40`,
  )
  return (
    <ScrollView
      contentContainerStyle={{ paddingBottom: insets.bottom + 16, paddingTop: insets.top + 16 }}
      style={{ backgroundColor: colors.background }}
    >
      <Button onPress={() => router.back()} testID="back" title={m.common_back()} />
      {data.map(({ block, lines, name, topo, upright }) => (
        <LinkRow
          detail={`${topo} · ${lines}${upright ? ' · upright' : ''}`}
          icon="block"
          key={topo}
          name={String(name ?? block)}
          onPress={() => router.navigate(`/blocks/${block}/topos/${topo}`)}
          testID={`topo-${topo}`}
        />
      ))}
    </ScrollView>
  )
}
