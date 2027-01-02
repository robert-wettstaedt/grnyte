import { useQuery } from '@powersync/react'
import { useLocalSearchParams } from 'expo-router'
import type { ComponentProps } from 'react'
import { SpotPage } from '../../../map/picker/SpotPage'
import { m } from '../../../paraglide/messages'
import { blockQuery } from '../device/editedBlock'

type Props = Omit<ComponentProps<typeof SpotPage>, 'action' | 'areaId' | 'base' | 'title'> & {
  /** Whose pages `layers` and `credits` are. */
  path: 'edit' | 'location'
}

/** The page to pick a block's spot on, which starts on what lies around the block. */
export function LocationMap({ path, ...page }: Props) {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [sql, parameters] = blockQuery(id)
  const block = useQuery<{ areaFk: number }>(sql, parameters).data[0]
  return (
    <SpotPage
      {...page}
      action={{ label: m.common_done(), saves: true }}
      areaId={block?.areaFk}
      base={`/blocks/${id}/${path}`}
      title={m.blocks_add_setLocationTitle()}
    />
  )
}
