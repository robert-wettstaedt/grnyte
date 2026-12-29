import { Row, Text, type RowProps } from '@expo/ui'
import { shownCount, useIconScale, useTextSize, type TileProps } from './look/look'
import { TileIcon } from './TileIcon'

type Props = Pick<TileProps, 'count' | 'icon' | 'label' | 'labelled' | 'selected'> & {
  ink: string
  modifiers?: RowProps['modifiers']
}

/** As `TileFace.tsx`, on one line as Material asks, and with the label only on a labelled tile. */
export function TileFace({ count, icon, ink, label, labelled, modifiers, selected }: Props) {
  const iconScale = useIconScale()
  const size = useTextSize()
  const savers = shownCount(count)
  return (
    <Row alignment="center" modifiers={modifiers} spacing={6}>
      <TileIcon color={ink} icon={icon} selected={selected} size={(labelled ? 20 : 22) * iconScale} />
      {labelled && (
        <Text numberOfLines={1} textStyle={{ color: ink, fontSize: size(14), fontWeight: '600' }}>
          {label}
        </Text>
      )}
      {savers && <Text textStyle={{ color: ink, fontSize: size(14), fontWeight: '600' }}>{savers}</Text>}
    </Row>
  )
}
