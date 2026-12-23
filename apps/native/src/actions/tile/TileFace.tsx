import { Row, Text, type RowProps } from '@expo/ui'
import { LABEL_SIZE, shownCount, useIconScale, useTextSize, type TileProps } from './look'
import { TileIcon } from './TileIcon'

type Props = Pick<TileProps, 'count' | 'icon' | 'label' | 'labelled' | 'selected'> & {
  iconModifiers?: RowProps['modifiers']
  ink: string
  modifiers?: RowProps['modifiers']
}

/** What a tile shows: its icon and count, and its label on the labelled one. */
export function TileFace({ count, icon, iconModifiers, ink, label, labelled, modifiers, selected }: Props) {
  const iconScale = useIconScale()
  const size = useTextSize()
  const savers = shownCount(count)
  return (
    <Row alignment="center" modifiers={modifiers} spacing={6}>
      <TileIcon
        color={ink}
        icon={icon}
        modifiers={iconModifiers}
        selected={selected}
        size={(labelled ? 20 : 22) * iconScale}
      />
      {labelled && (
        <Text numberOfLines={1} textStyle={{ color: ink, fontSize: size(LABEL_SIZE), fontWeight: '600' }}>
          {label}
        </Text>
      )}
      {savers && <Text textStyle={{ color: ink, fontSize: size(14), fontWeight: '600' }}>{savers}</Text>}
    </Row>
  )
}
