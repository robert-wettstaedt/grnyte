import { usePowerSync, useQuery } from '@powersync/react'
import { Button, Text, View } from 'react-native'
import { openDirections, shareLink } from '../../handoff/open'
import { saveFavorite } from '../../handoff/save'
import { m } from '../../paraglide/messages'
import { useSignedIn } from '../../sync/collections'

/** Temporary: save, share and directions on one synced block, until the place screens call them (#1272). */
export function Handoffs() {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const block = useQuery<{ lat: number; long: number; name: string; nid: number }>(
    `select b.nid, b.name, g.lat, g.long from blocks b join geolocations g on g.nid = b.geolocation_fk
     where b.nid > 0 order by b.nid limit 1`,
  ).data[0]
  const saved =
    useQuery('select nid from favorites where auth_user_fk = ? and block_fk = ?', [account, block?.nid ?? 0]).data
      .length > 0

  if (block == null) return <Text>No block with a location (or still syncing).</Text>
  return (
    <View style={{ gap: 8 }}>
      <Text>{block.name}</Text>
      <Button
        onPress={() => void saveFavorite(db, account, { entityId: block.nid, entityType: 'block', saved: !saved })}
        testID="save"
        title={saved ? m.favorites_remove() : m.favorites_add()}
      />
      <Button onPress={() => shareLink(`/blocks/${block.nid}`)} testID="share" title={m.share_share()} />
      <Button onPress={() => openDirections(block)} testID="directions" title={m.common_directions()} />
    </View>
  )
}
